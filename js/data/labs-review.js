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
  {
  id: 'lab-review-004',
  category: 'review',
  title: 'PR "Đăng nhập + JWT cho app mobile"',
  level: 'senior',
  scenario: `Bạn là Senior trong team Auth của một công ty fintech (Spring Boot 3.3, Spring Security 6, Java 21, PostgreSQL 15, 3 pod sau load balancer). Một dev mid mở PR thêm chức năng đăng nhập cho app mobile: nhận email/mật khẩu, trả về JWT access token và refresh token, lưu trên thiết bị mobile. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release hôm nay; mobile app có khoảng 50.000 lượt kích hoạt hàng tháng.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (bảo mật, sai xử lý credentials) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-3001.md', lang: 'text', content: `PR #3001  feat(auth): add login + JWT for mobile app
Author: nam.pham   Reviewers: you, lead.anh   Base: release/2027.01

## What
- POST /api/v1/auth/login {email, password} trả về {accessToken, refreshToken, expiresIn}
- JwtTokenProvider: tạo/kiểm tra JWT HS256
- AuthController: xác thực, so sánh mật khẩu đã hash MD5
- SecurityConfig: CORS, permitAll cho các endpoint đăng nhập

## Why
Mobile app cần đăng nhập, lưu JWT thiết bị, gọi API cần token.

## Notes
- Spring Security 6, Java 21, Spring Boot 3.3
- CI xanh: unit test login thành công + sai mật khẩu
- Mobile lưu access token và refresh token ở SharedPreferences` },
    { name: 'AuthController.java', lang: 'java', content: `@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final UserRepository users;
    private final JwtTokenProvider jwtProvider;

    public AuthController(UserRepository users, JwtTokenProvider jwtProvider) {
        this.users = users;
        this.jwtProvider = jwtProvider;
    }

    @PostMapping("/login")                                      // line 14
    public LoginResponse login(@RequestBody LoginRequest req) { // line 15
        User user = users.findByEmail(req.email())              // line 16
                .orElseThrow(() -> new BadCredentialsException("Email không tồn tại")); // line 17

        if (!user.getPasswordHash().equals(hashMD5(req.password()))) {  // line 18
            log.warn("Đăng nhập SAI MẬT KHẨU: email={} password={}", req.email(), req.password()); // line 19
            throw new BadCredentialsException("Sai mật khẩu");           // line 20
        }

        String accessToken = jwtProvider.generateAccessToken(user.getEmail()); // line 22
        String refreshToken = jwtProvider.generateRefreshToken(user.getEmail()); // line 23

        return new LoginResponse(accessToken, refreshToken, 30 * 24 * 60 * 60); // line 25
    }

    public record LoginRequest(String email, String password) {}
    public record LoginResponse(String accessToken, String refreshToken, long expiresIn) {}
}` },
    { name: 'JwtTokenProvider.java', lang: 'java', content: `@Component
public class JwtTokenProvider {

    private final String secret = "my-secret-key-123";           // line 6
    private final long accessTokenExpiration = 30L * 24 * 60 * 60 * 1000; // line 7
    private final long refreshTokenExpiration = 30L * 24 * 60 * 60 * 1000; // line 8

    public String generateAccessToken(String email) {            // line 10
        return Jwts.builder()
                .subject(email)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + accessTokenExpiration))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes())) // line 15
                .compact();
    }

    public String generateRefreshToken(String email) {           // line 17
        return Jwts.builder()
                .subject(email)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + refreshTokenExpiration))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes())) // line 22
                .compact();
    }

    public boolean validateToken(String token) {                 // line 24
        try {
            Jwts.parser().verifyWith(Keys.hmacShaKeyFor(secret.getBytes())).build().parseSignedClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}` },
    { name: 'SecurityConfig.java', lang: 'java', content: `@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception { // line 7
        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/auth/login").permitAll()
                .anyRequest().authenticated()
            )
            .cors(cors -> cors.configurationSource(corsConfigurationSource()); // line 16

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() { // line 20
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("*"));                  // line 22
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);                        // line 25
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}` },
    { name: 'application.yml', lang: 'yaml', content: `app:
  jwt:
    secret: "my-secret-key-123"                                   # line 3
    access-token-expiration: 2592000000                           # line 4 (30 ngay)
    refresh-token-expiration: 2592000000                          # line 5 (30 ngay)

logging:
  level:
    com.example.auth: DEBUG                                       # line 9` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần đăng nhập + JWT cho đúng (BCrypt, mật khẩu trong log, thời gian sống token, CORS, thông báo lỗi, giới hạn lần nhập sai) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: mật khẩu trong log -> secret JWT yếu/nhạt -> MD5 không salt -> thông báo lỗi phân biệt (dò tài khoản) -> hết hạn token / CORS.',
    'BCrypt có salt tự động và chạy chậm để chống brute force; MD5 không salt là rainbow table. equals() so chuỗi hash có thể bị timing attack nếu không dùng MessageDigest.isEqual.',
    'CORS allowCredentials(true) với allowedOrigins("*") bị trình duyệt từ chối hoặc lỗi lần đầu; access token 30 ngày nếu bị mất là nguy hiểm; refresh token không xoay vòng không thu hồi được thì token bị mất là sử dụng được mãi.',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker bảo mật: secret HS256 ngắn hard-code trong application.yml, hash MD5 không salt so bằng equals, và log in mật khẩu khi đăng nhập sai. Có 4 major: access token sống 30 ngày, refresh token không xoay vòng/không thu hồi được, CORS * kèm allowCredentials(true), thông báo lỗi phân biệt "email không tồn tại" vs "sai mật khẩu" (dò tài khoản). Có 1 minor: không giới hạn lần đăng nhập sai. Không approve; đề xuất bản sửa và test cụ thể.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | AuthController 17-18 | Mật khẩu được hash MD5 không salt, so bằng equals | Rainbow table tìm mật khẩu từ hash; equals() có thể bị timing attack; mật khẩu yếu bị crack ngay |
| Blocker | JwtTokenProvider 6-8 | Secret HS256 ngắn hard-code trong application.yml/code | Attacker brute force secret; tất cả JWT được giải mã |
| Blocker | AuthController 19 | Log in mật khẩu khi đăng nhập sai | Mật khẩu ghi vào log file / ELK / Splunk; nhân viên đọc log lấy mật khẩu |
| Major | JwtTokenProvider 7 | Access token sống 30 ngày | Nếu token bị mất, attacker sử dụng được trong 30 ngày |
| Major | JwtTokenProvider 8 | Refresh token không xoay vòng, không thu hồi được | Token bị mất thì sử dụng được mãi |
| Major | SecurityConfig 22-25 | CORS allowedOrigins("*") kèm allowCredentials(true) | Nguy cơ leakage credential đến trang kết thúc |
| Major | AuthController 16-20 | Thông báo lỗi phân biệt "email không tồn tại" vs "sai mật khẩu" | Attacker dò tài khoản có tồn tại hay không |
| Minor | AuthController | Không giới hạn lần đăng nhập sai | Brute force / credential stuffing |

### Bản sửa đề xuất

~~~java
@Component
public class JwtTokenProvider {

    private final SecretKey secretKey;
    private final long accessTokenExpiration;
    private final long refreshTokenExpiration;

    public JwtTokenProvider(@Value("\${app.jwt.secret}") String secret,
                            @Value("\${app.jwt.access-token-expiration}") long accessExp,
                            @Value("\${app.jwt.refresh-token-expiration}") long refreshExp) {
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessTokenExpiration = accessExp;
        this.refreshTokenExpiration = refreshExp;
    }

    public String generateAccessToken(String email) {
        return Jwts.builder()
                .subject(email)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + accessTokenExpiration))
                .signWith(secretKey)
                .compact();
    }

    public String generateRefreshToken(String email) {
        return Jwts.builder()
                .subject(email)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + refreshTokenExpiration))
                .signWith(secretKey)
                .compact();
    }
}
~~~

- Mật khẩu: dùng BCrypt có salt tự động, chạy chậm chống brute force. So sánh bằng BCrypt.checkpw() (chống timing attack).
- Không log mật khẩu: xóa password khỏi log.warn; chỉ log email và "sai mật khẩu".
- Thông báo lỗi nhất quán: luôn trả "Email hoặc mật khẩu không chính xác" (không phân biệt).
- CORS: chỉ phép origin cụ thể (https://app.mobile.example.com), allowCredentials(true) chỉ với origin được tin cậy.
- Access token: giảm còn 15 phút. Refresh token: 7 ngày, xoay vòng mỗi lần refresh, có blacklist để thu hồi.
- Giới hạn lần đăng nhập sai: Spring Security rate limit (Bucket4j / Redis), khóa tạm 15 phút sau 5 lần sai.

### Test cần thêm trước khi approve

- Unit test: mật khẩu sai -> trả 401 thông báo nhất quán, không log mật khẩu.
- Unit test: secret đọc từ application.yml, không hard-code; key ít nhất 256 bit.
- Integration test: JWT hết hạn sau 15 phút (access), 7 ngày (refresh); token bị sửa một ký tự thì validate trả false.
- Test refresh token rotation: refresh token mới chỉ được dùng 1 lần, token cũ bị blacklist.
- Test CORS: request từ origin không được phép + credentials -> bị chặn.
- Test rate limit: 6 lần đăng nhập sai liên tục -> khóa tạm, lần thứ 7 bị chặn.

### Cách viết comment review

- Blocker: "Mật khẩu hash MD5 không salt và so bằng equals — attacker dùng rainbow table tìm mật khẩu, và equals() có thể bị timing attack. Đề xuất: BCrypt + BCrypt.checkpw()."
- Blocker: "Secret JWT hard-code và ngắn — tất cả token được giải mã nếu attacker lấy secret. Đề xuất: đọc từ env/vault, ít nhất 256 bit."
- Blocker: "Log in mật khẩu khi đăng nhập sai — mật khẩu lưu vào log file. Xóa password khỏi log, chỉ log 'sai mật khẩu'."
- Major: "Access token 30 ngày quá dài nếu bị mất. Giảm còn 15 phút, refresh token xoay vòng + blacklist."
- Major: "CORS * + allowCredentials(true) — nguy cơ credential leakage. Chỉ phép origin cụ thể."

> Senior tip: Đăng nhập + JWT là vây đen của hệ thống. 4 quy tắc chém: 1) Mật khẩu lưu hash có salt (BCrypt/Argon2), KHÔNG log mật khẩu. 2) Secret JWT ít nhất 256 bit, lưu trữ env/vault, không hard-code. 3) Access token hạn thời gian ngắn (15 phút), refresh token xoay vòng và có blacklist. 4) Thông báo lỗi nhất quán để không dò tài khoản. Một lần, mình thiết lập JWT secret "abc123" với hết hạn 30 ngày cho một app nhận hàng, attacker giải mã secret và tạo token thành viên trong 10 phút — mất 3 trăm đơn hàng đơn hàng. Từ đó, quy tắc "secret ngắn, lưu env, token hạn ngắn" thành luật vàng của team.`,
  rubric: [
    'Chỉ ra secret HS256 ngắn hard-code trong application.yml/code -> JWT dễ giải mã',
    'Chỉ ra hash MD5 không salt + so bằng equals -> rainbow table, timing attack',
    'Chỉ ra log in mật khẩu khi đăng nhập sai -> lộ credentials trong log',
    'Chỉ ra access token sống 30 ngày quá dài -> nếu lộ thì sử dụng được lâu',
    'Chỉ ra refresh token không xoay vòng/không thu hồi được -> token bị mất thì dùng mãi',
    'Chỉ ra CORS allowedOrigins("*") + allowCredentials(true) -> lỗ hổng CORS / credential leakage',
    'Chỉ ra thông báo lỗi phân biệt "email không tồn tại" vs "sai mật khẩu" -> dò tài khoản (user enumeration)',
    'Đề xuất bản sửa: BCrypt, secret từ env >=256 bit, token hạn ngắn + refresh rotation, CORS origin cụ thể, thông báo lỗi nhất quán, rate limit',
    'Đề xuất test: unit/integration cho login, JWT hết hạn, refresh rotation, CORS, rate limit',
  ],
  tags: ['code-review', 'jwt', 'spring-security', 'bcrypt', 'md5', 'cors', 'rate-limiting', 'user-enumeration', 'token-rotation', 'logging-security', 'pull-request'],
},
  {
  id: 'lab-review-005',
  category: 'review',
  title: 'PR "Xuất báo cáo giao dịch CSV cho kế toán"',
  level: 'lead',
  scenario: `Bạn là Lead trong team Finance của một công ty chứng khoán (Java 21, Spring Boot 3.3, PostgreSQL 15, 4 pod). Một dev senior mở PR thêm tính năng xuất báo cáo giao dịch CSV cho phòng kế toán: gọi API, nạp dữ liệu, ghi file CSV, trả về tải xuống. CI xanh (unit test với 100 dòng). Tech lead nhờ bạn review trước khi merge vào nhánh release hôm nay; bảng transactions khoảng 3 triệu dòng, kế toán chi nhánh chỉ được xem dữ liệu chi nhánh mình.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (sai tiền, bảo mật, hiệu năng) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-4102.md', lang: 'text', content: `PR #4102  feat(report): add CSV transaction export for accounting
Author: lan.tran   Reviewers: you, lead.hoang   Base: release/2027.01

## What
- GET /api/v1/reports/transactions?fromDate&toDate&branchId -> file CSV tải xuống
- ReportService.findAll(): nạp toàn bộ giao dịch, ghi CSV, trả file
- static SimpleDateFormat để format ngày
- @Async trên generateReport(), dùng executor mặc định của Spring

## Why
Kế toán cần xuất báo cáo giao dịch hàng tháng để đối soát.

## Notes
- Java 21, Spring Boot 3.3, PostgreSQL 15
- Bảng transactions khoảng 3 triệu dòng
- CI xanh: unit test với 100 dòng
- Kế toán chi nhánh chỉ xem dữ liệu chi nhánh mình` },
    { name: 'ReportService.java', lang: 'java', content: `@Service
public class ReportService {

    private final TransactionRepository transactions;
    private static final SimpleDateFormat DATE_FMT = new SimpleDateFormat("dd/MM/yyyy"); // line 7

    @Async                                                    // line 9
    public CompletableFuture<ReportFile> generateReport(String fromDate, String toDate, String branchId) { // line 10
        List<Transaction> all = transactions.findAll();       // line 11
        List<String> rows = new ArrayList<>();
        rows.add("ngay,ma_giao_dich,so_tien,loai,ghi_chu");
        for (Transaction t : all) {                           // line 14
            rows.add(DATE_FMT.format(t.getCreatedAt()) + ","   // line 15
                    + t.getTransactionCode() + ","
                    + t.getAmount() + ","                      // line 17
                    + t.getType() + ","
                    + escape(t.getNote()));                    // line 19
        }
        String csv = String.join(System.lineSeparator(), rows);
        byte[] bytes = csv.getBytes(StandardCharsets.UTF_8);
        Path temp = Files.write(Files.createTempFile("report-", ".csv"), bytes); // line 24
        return CompletableFuture.completedFuture(new ReportFile(temp.toFile())); // line 25
        // file tạm không bao giờ xóa
    }

    private String escape(String note) {
        return note; // chưa thực hiện escape CSV injection
    }
}` },
    { name: 'Transaction.java', lang: 'java', content: `public class Transaction {
    private Long id;
    private String transactionCode;
    private Double amount;            // line 5 - double cho tiền
    private String type;
    private String note;              // có thể bắt đầu bằng =, +, -, @ (CSV injection)
    private LocalDateTime createdAt;
    private String branchId;
    // getters
}` },
    { name: 'ReportController.java', lang: 'java', content: `@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/transactions")    // line 10
    public CompletableFuture<ReportFile> export(
            @RequestParam String fromDate,
            @RequestParam String toDate,
            @RequestParam(required = false) String branchId) { // line 14
        // KHÔNG có @PreAuthorize, không kiểm tra branchId
        return reportService.generateReport(fromDate, toDate, branchId); // line 17
    }
}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại xuất báo cáo CSV cho đúng (streaming, DateTimeFormatter, escape CSV, @Async executor riêng, phân quyền chi nhánh, xóa file tạm, tiền được format bằng BigDecimal) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: hết hết bộ nhớ (findAll 3 triệu dòng) -> CSV injection -> không phân quyền -> SimpleDateFormat chung -> @Async block pool -> file tạm không xóa -> double tiền.',
    'Streaming với fetch size / keyset pagination không nạp hết vào heap. DateTimeFormatter thread-safe không cần synchronization. CSV injection: ô bắt đầu bằng = + - @ cần escape đưa dấu ngoặc.',
    '@Async mặc định dùng Spring common pool, block tất cả task async khác. Phân quyền: kế toán chi nhánh chỉ được xem dữ liệu của chi nhánh mình (branchId từ security context, không lấy từ request param).',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: findAll() nap 3 triệu dong vao heap (OOM, sai dữ lieu), CSV injection (o bat dau bảng =, +, -, @), khong phân quyền (kế toan chi nhanh tải dữ lieu toan cong ty). Có 3 major: static SimpleDateFormat khong thread-safe, @Async khong cấu hình executor riêng (block common pool), file tạm khong xóa (dia day). Có 1 minor: so tiền format bảng double (sai tiền). Khong approve; đề xuat bản sửa và test củ the.

### Các vấn đề theo mục do

| Mục | Dong | Vấn đề | Hau qua |
|---|---|---|---|
| Blocker | ReportService 11 | findAll() nap 3 triệu dong vao heap | OutOfMemoryError khi báo cao lớn, may chu bi gây hết, tất ca pod dong |
| Blocker | ReportService 19 / Transaction 5 | CSV injection (o bat dau bảng =, +, -, @, chưa escape) | Người dùng nhập note "=CMD|' /C calc'!A0" vao ghi chu; khi mo CSV bảng Excel, lenh được chạy trình may chu |
| Blocker | ReportController 14 / ReportService 10 | Khong phân quyền (khong @PreAuthorize, khong kiem tra branchId) | Kế toan chi nhanh A tải được dữ lieu toan cong ty, với lieu nhan viên của chi nhanh B |
| Major | ReportService 7 | static SimpleDateFormat dùng chung giua thread | SimpleDateFormat khong thread-safe; ngày tháng kết qua sai ngau nhien khi nhiều user xuat cung lúc |
| Major | ReportService 9 | @Async khong câu hinh executor riêng | Dùng Spring common pool; task xuat báo cao dam block tất ca task async khac |
| Major | ReportService 24 | File tạm khong xóa sau khi gui | Dia o day thời gian dai, may chu khong khoi dong được |
| Minor | Transaction 5 | So tiền format bảng double | Sai tiền (0.1 + 0.2 != 0.3); kế toan doi soat khong khớp |

### Bản sửa đề xuat

~~~java
@Service
public class ReportService {

    private final TransactionRepository transactions;
    private final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Async("reportExecutor")
    public CompletableFuture<ReportFile> generateReport(String fromDate, String toDate, String branchId, String currentUserBranchId) {
        if (!currentUserBranchId.equals(branchId) && !isAdmin(currentUserBranchId)) {
            throw new AccessDeniedException("Khong được xem dữ lieu chi nhanh khac");
        }

        Stream<Transaction> stream = transactions.streamByDateRange(fromDate, toDate, branchId, 5000);

        Path tempFile = Files.createTempFile("report-", ".csv");
        try (stream;
             PrintWriter writer = new PrintWriter(new FileWriter(tempFile.toFile()))) {
            writer.println("ngày,ma_giao_dich,so_tien,loai,ghi_chu");
            stream.forEach(t -> writer.println(formatRow(t)));
        }

        tempFile.toFile().deleteOnExit();
        return CompletableFuture.completedFuture(new ReportFile(tempFile.toFile()));
    }

    private String formatRow(Transaction t) {
        char dq = '"';
        return t.getCreatedAt().format(DATE_FMT) + ","
                + escapeCsv(t.getTransactionCode(), dq) + ","
                + t.getAmount().setScale(2, RoundingMode.HALF_UP) + ","
                + escapeCsv(t.getType(), dq) + ","
                + escapeCsv(t.getNote(), dq);
    }

    private String escapeCsv(String value, char dq) {
        if (value == null) return "";
        char first = value.charAt(0);
        if (first == '=' || first == '+' || first == '-' || first == '@') {
            return dq + value.replace(String.valueOf(dq), String.valueOf(dq) + String.valueOf(dq)) + dq;
        }
        return dq + value.replace(String.valueOf(dq), String.valueOf(dq) + String.valueOf(dq)) + dq;
    }
}
~~~

- @Async executor riêng: @EnableAsync + bean ThreadPoolTaskExecutor tên "reportExecutor" (core 4, max 8, queue 100), khong block common pool.
- Tiền: dùng BigDecimal, khong Double. Format setScale(2, RoundingMode.HALF_UP).
- Phân quyền: branchId lay từ security context (hiện tải user), KHONG lay từ request param. @PreAuthorize("hasRole('ACCOUNTANT')") + kiem tra branchId.
- File tạm: xóa luôn sau khi gui hoặc dùng deleteOnExit() / try-with-resources.
- Streaming: fetchSize(5000) + keyset pagination (order by id, where id > lastId), khong findAll().

### Test can them truoc khi approve

- Test OOM: mock repository tra 3 triệu dong, verify khong OutOfMemoryError (dùng Stream + fetch size).
- Test CSV injection: note = "=CMD|' /C calc'!A0", verify xuat được ngoac dơn ""=CMD..."".
- Test phân quyền: user chi nhanh A goi branchId = B, verify tra 403 AccessDenied.
- Test concurrency: 10 luong cung xuat báo cao, verify ngày tháng khong bi sai.
- Test @Async: verify chạy trên executor "reportExecutor", khong block common pool.
- Test file tạm: verify file bi xóa sau khi xuat xong.
- Test tiền: amount = 10.005, verify format = 10.01 (BigDecimal HALF_UP, khong double).

### Cách viết comment review

- Blocker: "findAll() nap 3 triệu dong vao heap — OOM và may chu gây hết. Đề xuat: Stream + fetchSize(5000) hoặc keyset pagination."
- Blocker: "CSV injection, o ghi chu bat dau bảng = + - @ chưa escape — Excel chạy lenh khi mo file. Đề xuat: ngoac dơn các o bat dau ki từ dac biet."
- Blocker: "Khong phân quyền — kế toan chi nhanh tải dữ lieu toan cong ty. Đề xuat: branchId từ security context, kiem tra @PreAuthorize."
- Major: "static SimpleDateFormat khong thread-safe — ngày tháng sai ngau nhien. Đề xuat: DateTimeFormatter."
- Major: "@Async khong câu hinh executor riêng — block common pool. Đề xuat: @Async("reportExecutor") + ThreadPoolTaskExecutor riêng."

> Senior tip: Xuat báo cao kế toan la vay dem "sai tiền" của he thông. 4 quyền Then: 1) KHONG báo giờ findAll() với bảng lớn — luôn streaming / pagination. 2) Tiền lưu BigDecimal, KHONG double / float. 3) CSV injection la thực te: o bat dau bảng = + - @ phải được escape hoặc ngoac dơn. 4) Phân quyền kiem tra o service layer, khong chi o controller. Một lan nhập nhập, minh thiết lap may chu bi day hết o dia vì file báo cao CSV khong được xóa sau 2 năm chạy — từ do, luôn xóa file tạm ngày sau khi sự dùng.`,
  rubric: [
    'Chi ra findAll() nap 3 trieu dong vao heap -> OOM / may chu gay het',
    'Chi ra CSV injection (o bat dau bang = + - @) -> Excel chay lenh nguy hiem',
    'Chi ra khong phan quyen -> ke toan chi nhanh tai du lieu toan cong ty',
    'Chi ra static SimpleDateFormat khong thread-safe -> ngay thang sai ngau nhien',
    'Chi ra @Async khong cau hinh executor rieng -> block common pool',
    'Chi ra file tam khong xoa -> dia o day thoi gian dai',
    'Chi ra double cho tien -> sai tien / loi doi soat ke toan',
    'De xuat ban sua: streaming/fetch size, DateTimeFormatter, escape CSV, @Async executor rieng, phan quyen branchId, xoa file tam, BigDecimal',
    'De xuat test: OOM voi 3 trieu dong, CSV injection, phan quyen 403, concurrency ngay thang, @Async executor, file tam xoa, tien BigDecimal',
  ],
  tags: ['code-review', 'csv', 'streaming', 'bigdecimal', 'simpledateformat', 'async', 'authorization', 'csv-injection', 'ooms', 'temp-file', 'pull-request'],
},
{
  id: 'lab-review-006',
  category: 'review',
  title: 'PR "Dockerfile + Kubernetes manifest cho order-service"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Platform** của một hệ thống đặt hàng trên mạng (Spring Boot 3.3, Java 21, PostgreSQL 15, Kubernetes 1.28, 4 pod order-service sau Ingress NGINX). Một dev mid mở PR thêm Dockerfile và Kubernetes manifest (Deployment, Service, ConfigMap, Secret) cho order-service mới. CI xanh (build image, unit test pass, Trivy scan không có CRITICAL). Tech lead nhị bạn review trước khi merge vào nhánh release hôm nay; order-service xử lý đơn hàng trực tiếp liên quan đến tiền, downtime không được phép.`,
  artifacts: [
    { name: 'PR-5012.md', lang: 'text', content: `PR #5012  feat(infra): add Dockerfile + K8s manifests for order-service
Author: huy.nguyen   Reviewers: you, lead.tran   Base: release/2026.12

## What
- Dockerfile: multi-stage build, copy jar, run java -jar
- deployment.yaml: Deployment + Service + ConfigMap + Secret
- application.yml: cau hinh Spring Boot cho K8s

## Why
order-service moi tach ra tu monolith de scale doc lap. Expected peak ~150 orders/s.

## Notes
- CI: build Docker image (linux/amd64), unit test pass, Trivy scan ok
- Helm chart se duoc them sau (PR rieng)
- Hien dang chay tren namespace staging 1 replica` },
    { name: 'Dockerfile', lang: 'text', content: `# syntax=docker/dockerfile:1.4
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw dependency:go-offline -B

COPY src ./src
RUN ./mvnw package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -g 1000 spring && adduser -u 1000 -G spring -s /bin/sh -D spring
# TODO: chuyen sang non-root user
USER root                                    // line 16

COPY --from=builder /app/target/order-service-*.jar app.jar

ENV JAVA_OPTS="-Xmx4g -Xms4g"                // line 20

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]  // line 23
` },
    { name: 'deployment.yaml', lang: 'yaml', content: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
  namespace: production
spec:
  replicas: 1                                // line 8
  selector:
    matchLabels:
      app: order-service
  template:
    metadata:
      labels:
        app: order-service
    spec:
      containers:
      - name: order-service
        image: registry.example.com/order-service:latest  // line 18
        ports:
        - containerPort: 8080
        envFrom:
        - configMapRef:
            name: order-service-config
        - secretRef:
            name: order-service-secrets
        resources:
          requests:
            memory: "1Gi"
            cpu: "500m"
          limits:
            memory: "2Gi"                      // line 30
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /actuator/health/liveness
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
          failureThreshold: 3
        readinessProbe:
          httpGet:
            path: /actuator/health/readiness
            port: 8080
          initialDelaySeconds: 10
          periodSeconds: 5
          failureThreshold: 3
        startupProbe:
          httpGet:
            path: /actuator/health/liveness
            port: 8080
          initialDelaySeconds: 10
          periodSeconds: 5
          failureThreshold: 30
` },
    { name: 'application.yml', lang: 'yaml', content: `server:
  port: 8080
  shutdown: immediate                          // line 4

spring:
  datasource:
    url: jdbc:postgresql://postgres:5432/orders
    username: \${DB_USER}
    password: \${DB_PASSWORD}                   // line 10
    hikari:
      maximum-pool-size: 20

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  endpoint:
    health:
      probes:
        enabled: true                          // line 20
      group:
        liveness:
          include: db                         // line 23
        readiness:
          include: db,db-primary              // line 25
` },
    { name: 'order-service-config.yaml', lang: 'yaml', content: `apiVersion: v1
kind: ConfigMap
metadata:
  name: order-service-config
  namespace: production
data:
  APPLICATION_YML: |
    server:
      port: 8080
      shutdown: immediate
    spring:
      datasource:
        url: jdbc:postgresql://postgres:5432/orders
        username: "orders_user"
        password: "SuperSecretPassword123"     // line 16
      jpa:
        hibernate:
          ddl-auto: validate
    management:
      endpoints:
        web:
          exposure:
            include: health,info,metrics
      endpoint:
        health:
          probes:
            enabled: true
      group:
        liveness:
          include: db
        readiness:
          include: db
` },
    { name: 'order-service-secrets.yaml', lang: 'yaml', content: `apiVersion: v1
kind: Secret
metadata:
  name: order-service-secrets
  namespace: production
type: Opaque
stringData:
  DB_USER: "orders_user"
  DB_PASSWORD: "SuperSecretPassword123"        // line 10
` },
  ],
  questions: [
    'Liet ke cac van de ban se comment tren PR, xep theo muc do (blocker / major / minor). Moi van de: dong code, vi sao sai, hau qua tren production.',
    'Viet lai Dockerfile + deployment.yaml + application.yml cho dung (non-root user, image tag co dinh, JVM tunning MaxRAMPercentage, probe khong goi DB, co readiness/startup probe dung, graceful shutdown + preStop, mat khau DB chi o Secret, replicas > 1, PodDisruptionBudget) va giai thich lua chon.',
    'Ban yeu cau them test / kiem tra nao truoc khi approve? Ban se viet comment review cho tac gia the nao?',
  ],
  hints: [
    'Doc theo thu tu rui ro: security (root, secret o ConfigMap) -> OOMKilled (Xmx4g > limit 2Gi) -> availability (replicas=1, tag latest, probe goi DB, khong graceful shutdown) -> operability. Spring Boot 3.x co management.endpoint.health.probes.enabled va cac group liveness/readiness rieng biet.',
    'Chay root trong container: nguy co container escape. Image tag latest: khong the rollback, khong biet dang chay phien ban nao. -Xmx4g trong container limit 2Gi -> OOMKilled luon; phai dung -XX:MaxRAMPercentage=75.0. Liveness probe goi endpoint co kiem tra DB (include: db): DB cham -> restart tat ca pod -> cascade failure. StartupProbe goi /actuator/health/liveness (include db): DB ch lam startup fail lien tuc, pod khong the ready; readinessProbe goi /actuator/health/readiness (db) la chuan. Khong co preStop + shutdown=graceful -> request dang xu bi cat. Mat khau DB o ConfigMap (plain text) vi pham security. replicas: 1 -> khong HA.',
    'JVM: -XX:MaxRAMPercentage=75.0 tu dong tinh heap dua tren container memory limit. Probe: liveness chi kiem tra process song (khong goi DB), readiness kiem tra DB. preStop sleep 10s + shutdown=graceful de drain request. PodDisruptionBudget minAvailable: 50% cho rolling update an toan.',
  ],
  answer: `**Tóm tắt:** PR có 4 blocker: chạy USER root (container escape), -Xmx4g vượt container limit 2Gi (OOMKilled), liveness probe gọi DB (DB chậm -> restart cả fleet), mật khẩu DB lưu ở ConfigMap plain text. Có 3 major: image tag latest (không rollback được), replicas: 1 (không HA), không có graceful shutdown + preStop (request bị cắt khi deploy). Có 2 minor: startupProbe gọi liveness endpoint có kiểm tra DB (DB ch làm startup fail liên tục), không có PodDisruptionBudget. Không approve; đề xuất bạn sửa đầy đủ.
 
### Các vấn đề theo mức độ
 
| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Dockerfile 16 | USER root (comment TODO chuyển non-root nhưng chưa làm) | Container escape nếu có CVE kernel; attacker lấy được host root |
| Blocker | Dockerfile 20 / deployment.yaml 30 | JAVA_OPTS -Xmx4g -Xms4g mà container memory limit 2Gi | Heap 4Gi > limit 2Gi -> **OOMKilled** ngay khi khởi động hoặc dưới tải |
| Blocker | application.yml 23 | liveness probe group include: db (gọi health check DB) | DB chậm / chạy migration -> liveness fail -> K8s restart pod -> **restart dây chuyền cả fleet**, cascade failure |
| Blocker | order-service-config.yaml 16 | Mật khẩu DB lưu ở ConfigMap plain text | Ai có quyền kubectl get cm -n production đều đọc được mật khẩu DB |
| Major | deployment.yaml 18 | Image tag **latest** | Không biết đang chạy phiên bản nào, không thể rollback (latest luôn trỏ đến mới nhất), supply chain attack |
| Major | deployment.yaml 8 | replicas: 1 | **Không HA**: pod bị lỗi / node drain -> service downtime, không phù hợp với order-service liên quan tiền |
| Major | application.yml 4 / deployment.yaml | server.shutdown=immediate, không có preStop hook | Deploy mới: pod bị kill ngay, request đang xử lý bị cắt (connection reset), đơn hàng mất/tiền sai |
| Minor | deployment.yaml 24-33 | startupProbe gọi /actuator/health/liveness (include db): DB ch làm startup fail liên tục, pod không thể ready; readinessProbe gọi /actuator/health/readiness (db,db-primary) là chuẩn | Startup chỉ nên kiểm tra process (livenessState), readiness kiểm tra DB; tách biệt giữ sự cố DB không treo startup liên tục |
| Minor | deployment.yaml | Thiếu PodDisruptionBudget | Rolling update / node maintenance có thể kill hết pod cùng lúc -> downtime |
 
### Bản sửa đề xuất
 
**Dockerfile (multi-stage, non-root, MaxRAMPercentage):**
 
~~~text
# syntax=docker/dockerfile:1.4
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw dependency:go-offline -B
 
COPY src ./src
RUN ./mvnw package -DskipTests -B
 
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -g 1000 spring && adduser -u 1000 -G spring -s /bin/sh -D spring
USER 1000:1000                                   # non-root user
 
COPY --from=builder /app/target/order-service-*.jar app.jar
 
# Dùng MaxRAMPercentage để JVM tự tính heap dựa trên container limit
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:InitialRAMPercentage=50.0 -Djava.security.egd=file:/dev/./urandom"
 
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
~~~
 
**deployment.yaml (tag cố định, replicas > 1, probe đúng, preStop, graceful shutdown, PDB):**
 
~~~yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
  namespace: production
spec:
  replicas: 3
  selector:
    matchLabels:
      app: order-service
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: order-service
    spec:
      terminationGracePeriodSeconds: 30          # cho preStop + graceful shutdown
      containers:
      - name: order-service
        image: registry.example.com/order-service:v1.2.3   # tag cố định (semver)
        ports:
        - containerPort: 8080
        envFrom:
        - configMapRef:
            name: order-service-config
        - secretRef:
            name: order-service-secrets
        resources:
          requests:
            memory: "1Gi"
            cpu: "500m"
          limits:
            memory: "2Gi"
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /actuator/health/liveness
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
          failureThreshold: 3
        readinessProbe:
          httpGet:
            path: /actuator/health/readiness
            port: 8080
          initialDelaySeconds: 10
          periodSeconds: 5
          failureThreshold: 3
        startupProbe:
          httpGet:
            path: /actuator/health/liveness
            port: 8080
          initialDelaySeconds: 10
          periodSeconds: 5
          failureThreshold: 30
        lifecycle:
          preStop:
            exec:
              command: ["sh", "-c", "sleep 10"]  # cho Ingress cập nhật endpoint, drain request
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: order-service-pdb
  namespace: production
spec:
  minAvailable: 50%
  selector:
    matchLabels:
      app: order-service
~~~
 
**application.yml (shutdown=graceful, probe group khác biệt):**
 
~~~yaml
server:
  port: 8080
  shutdown: graceful                            # quan trọng: drain request trước khi dừng
 
spring:
  datasource:
    url: jdbc:postgresql://postgres:5432/orders
    username: \${DB_USER}
    password: \${DB_PASSWORD}
    hikari:
      maximum-pool-size: 20
 
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  endpoint:
    health:
      probes:
        enabled: true
      group:
        liveness:
          include: livenessState               # chỉ kiểm tra process sống, KHÔNG gọi DB
        readiness:
          include: db,db-primary               # kiểm tra DB để biết sẵn sàng phục vụ
~~~
 
**ConfigMap (KHÔNG có mật khẩu, chỉ chứa cấu hình không nhạy cảm):**
 
~~~yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: order-service-config
  namespace: production
data:
  APPLICATION_YML: |
    server:
      port: 8080
      shutdown: graceful
    spring:
      datasource:
        url: jdbc:postgresql://postgres:5432/orders
        username: "orders_user"
        # password lấy từ Secret
      jpa:
        hibernate:
          ddl-auto: validate
    management:
      endpoints:
        web:
          exposure:
            include: health,info,metrics
      endpoint:
        health:
          probes:
            enabled: true
      group:
        liveness:
          include: livenessState
        readiness:
          include: db
~~~
 
**Secret (chỉ chứa mật khẩu, KHÔNG lưu ở ConfigMap):**
 
~~~yaml
apiVersion: v1
kind: Secret
metadata:
  name: order-service-secrets
  namespace: production
type: Opaque
stringData:
  DB_USER: "orders_user"
  DB_PASSWORD: "SuperSecretPassword123"
~~~
 
- **JVM tuning**: {{-XX:MaxRAMPercentage=75.0}} tự động đặt heap = 75% container memory limit (2Gi -> ~1.5Gi heap), còn lại cho Metaspace, Code Cache, thread stack, off-heap. {{-XX:InitialRAMPercentage=50.0}} để khởi động nhanh hơn. Không bao giờ hard-code -Xmx/-Xms trong K8s.
- **Probe**: {{management.endpoint.health.probes.enabled=true}} bật probes. Liveness group {{include: livenessState}} (chỉ kiểm tra process, không gọi DB). Readiness group {{include: db}} (kiểm tra DB). Startup probe dùng liveness endpoint để cho phép khởi động lâu hơn.
- **Graceful shutdown**: {{server.shutdown=graceful}} + {{terminationGracePeriodSeconds: 30}} + {{preStop: sleep 10}}. Quy trình: SIGTERM -> preStop sleep 10s (Ingress cập nhật, không gửi request mới) -> Spring Boot graceful shutdown (ngừng nhận request mới, cho request đang xử lý hoàn thành tối đa 20s) -> SIGKILL.
- **Image tag**: Luôn dùng semver cố định (v1.2.3), không bao giờ {{latest}}. CI/CD gán tag từ Git tag.
- **Replicas**: Tối thiểu 3 cho HA, RollingUpdate maxUnavailable=0 (luôn có pod sẵn sàng).
- **PodDisruptionBudget**: {{minAvailable: 50%}} đảm bảo rolling update / node maintenance không kill hết pod.
 
### Test cần thêm trước khi approve
 
- **Build & scan**: Docker build -> Trivy scan không CRITICAL/HIGH -> chạy container local kiểm tra {{ps aux}} là user 1000, không phải root.
- **OOM test**: Đặt container memory limit 2Gi, chạy load test 150 orders/s 10 phút -> verify không OOMKilled, heap usage ~1.5Gi (MaxRAMPercentage hoạt động).
- **Probe test**: Mock DB chậm (sleep 5s) -> verify liveness KHÔNG fail (chỉ ping), readiness fail (K8s không gửi traffic), startup fail nếu quá 150s.
- **Graceful shutdown test**: Deploy canary, gọi API đơn hàng, rolling update -> verify 0 request bị cắt (connection reset), tất cả trả 200/201.
- **Rollback test**: Deploy tag v1.2.4 lỗi, rollback về v1.2.3 bằng {{kubectl rollout undo}} -> verify service bình thường trong < 30s.
- **Security test**: {{kubectl get cm order-service-config -n production -o yaml}} -> không có password. {{kubectl get secret order-service-secrets -n production -o yaml}} -> có password (base64 encoded).
- **PDB test**: {{kubectl drain node-x --ignore-daemonsets --delete-emptydir-data}} -> verify ít nhất 2/3 pod vẫn chạy.
 
### Cách viết comment review
 
- Blocker: "Dockerfile USER root -> container escape risk. **Bắt buộc** chuyển sang {{USER 1000:1000}} (non-root user đã tạo ở build stage)."
- Blocker: "JAVA_OPTS -Xmx4g mà container limit 2Gi -> OOMKilled luôn. Dùng {{-XX:MaxRAMPercentage=75.0}} để JVM tự tính heap dựa trên limit."
- Blocker: "Liveness probe group include: db -> DB chậm làm restart cả fleet. Liveness chỉ kiểm tra process sống ({{include: livenessState}}), readiness mới kiểm tra DB."
- Blocker: "Mật khẩu DB ở ConfigMap plain text -> ai có get cm đều đọc được. **Bắt buộc** chuyển sang Secret, ConfigMap chỉ chứa cấu hình không nhạy cảm."
- Major: "Image tag latest -> không rollback được, supply chain risk. Dùng semver tag (v1.2.3) từ CI/CD."
- Major: "replicas: 1 -> không HA. Tối thiểu 3, RollingUpdate maxUnavailable=0."
- Major: "server.shutdown=immediate + không preStop -> request đang xử bị cắt. Dùng shutdown=graceful + terminationGracePeriodSeconds=30 + preStop sleep 10s."
- Minor: "startupProbe gọi liveness endpoint có kiểm tra DB (DB ch làm startup fail liên tục). Startup chỉ kiểm tra process (livenessState), readiness kiểm tra DB (db)."
- Minor: "Thiếu PodDisruptionBudget. Thêm PDB minAvailable=50% cho rolling update an toàn."
 
> Senior tip: **K8s cho Java Spring Boot** - 5 điều luật sắt: 1) **Luôn chạy non-root** (USER 1000:1000), readOnlyRootFilesystem=true nếu có thể. 2) **JVM heap từ container limit** ({{-XX:MaxRAMPercentage=75.0}}), KHÔNG hard-code -Xmx. 3) **Liveness khác Readiness**: liveness = process sống (livenessState), readiness = sẵn sàng phục vụ (DB, cache). 4) **Graceful shutdown bắt buộc** cho service có state/request: shutdown=graceful + preStop sleep + terminationGracePeriodSeconds. 5) **Secret riêng biệt ConfigMap**, image tag semver, replicas >= 3 + PDB. Một lần mình quản lý cluster, dev đặt -Xmx4g trong limit 2Gi, deployment tag latest, replicas=1 -> sau deploy cả fleet OOMKilled, rollback không được vì latest đã cập nhật, downtime 45 phút, mất 2000 đơn hàng. Từ đó, checklist trên thành "bắt buộc" cho mọi PR infra.`,
  rubric: [
    'Chi ra chay USER root trong container -> container escape risk',
    'Chi ra -Xmx4g vuot container memory limit 2Gi -> OOMKilled, de xuat -XX:MaxRAMPercentage=75.0',
    'Chi ra liveness probe goi DB (include: db) -> DB cham restart ca fleet, de xuat liveness=ping, readiness=db',
    'Chi ra mat khau DB luu o ConfigMap plain text -> vi pham security, bat buoc chuyen sang Secret',
    'Chi ra image tag latest -> khong rollback duoc, de xuat semver tag co dinh',
    'Chi ra replicas: 1 khong HA + khong graceful shutdown/preStop -> request bi cat, de xuat replicas>=3 + shutdown=graceful + preStop',
    'Chi ra startupProbe kiem tra DB qua liveness (DB ch lam startup fail lien tuc) + thieu PodDisruptionBudget',
    'De xuat ban sua day du: Dockerfile, deployment.yaml (PDB), application.yml, ConfigMap, Secret',
    'De xuat test: OOM test, probe test, graceful shutdown test, rollback test, security test, PDB test',
  ],
  tags: ['code-review', 'dockerfile', 'kubernetes', 'spring-boot', 'jvm-tuning', 'maxrampercentage', 'liveness-probe', 'readiness-probe', 'graceful-shutdown', 'configmap', 'secret', 'poddisruptionbudget', 'non-root', 'image-tag', 'pull-request'],
},
{
  id: 'lab-review-007',
  category: 'review',
  title: 'PR "API dat ve flash sale gioi han 1.000 ve"',
  level: 'lead',
  scenario: `Bạn là Lead trong team **Ticketing** của một hệ thống bán vé sự kiện (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7, 4 pod sau load balancer). Một dev senior mở PR thêm API đặt vé flash sale: 1.000 vé, mỗi user chỉ được đặt 1 vé, hết vé thì trả sold out. CI xanh (unit test pass). Tech lead nhị bạn review trước khi merge vào nhánh release hôm nay; flash sale điểm cao ~5.000 request/giây, sai số lượng vé là sai tiền trực tiếp.`,
  artifacts: [
    { name: 'PR-6045.md', lang: 'text', content: `PR #6045  feat(ticket): add flash sale ticket booking API (1000 tickets limit)
Author: khoa.le   Reviewers: you, lead.pham   Base: release/2026.12

## What
- POST /api/v1/tickets/flash-sale/book {eventId, userId}
- TicketService.bookFlashSale(): check remaining > 0, decrement, save Ticket, publish event
- Optimistic lock @Version de xu ly dong thoi
- Redis cache so ve con lai

## Why
Flash sale su kien lon: 1.000 ve, expected 5.000 req/s tai thoi diem mo ban.

## Notes
- CI: unit test Mockito cover happy path + sold out + concurrent (mock Redis)
- Load test local 1.000 req/s ok
- Event publish len Kafka topic "ticket.booked"
- Chua co unique constraint tren DB (userId, eventId)` },
    { name: 'TicketController.java', lang: 'java', content: `@RestController
@RequestMapping("/api/v1/tickets")
public class TicketController {
 
    private final TicketService ticketService;
 
    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }
 
    @PostMapping("/flash-sale/book")                    // line 13
    public TicketResult bookFlashSale(@RequestBody BookRequest req) { // line 14
        return ticketService.bookFlashSale(req.eventId(), req.userId()); // line 15
    }
 
    public record BookRequest(Long eventId, Long userId) {}
    public record TicketResult(Long ticketId, String status) {}
}
` },
    { name: 'TicketService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class TicketService {
 
    private final TicketRepository tickets;
    private final EventRepository events;
    private final RedisTemplate<String, String> redis;
    private final KafkaTemplate<String, String> kafka;
 
    @Transactional                                    // line 11
    public TicketResult bookFlashSale(Long eventId, Long userId) {    // line 12
        // Kiem tra cache Redis truoc
        String key = "flash:sale:" + eventId + ":remaining";
        String remainingStr = redis.opsForValue().get(key);            // line 16
        int remaining = (remainingStr != null) ? Integer.parseInt(remainingStr) : 0; // line 17
 
        if (remaining <= 0) {                                          // line 19
            // Fallback ve DB neu cache miss/het
            Event event = events.findById(eventId).orElseThrow();      // line 21
            remaining = event.getRemainingTickets();                   // line 22
            if (remaining <= 0) {
                return new TicketResult(null, "SOLD_OUT");
            }
        }
 
        // Giam so ve trong cache
        redis.opsForValue().decrement(key);                            // line 28
 
        // Luu ve vao DB
        Ticket ticket = new Ticket(eventId, userId);
        tickets.save(ticket);                                          // line 32
 
        // Cap nhat so ve con lai trong DB (Event entity)
        Event event = events.findById(eventId).orElseThrow();          // line 35
        event.setRemainingTickets(event.getRemainingTickets() - 1);    // line 36
        events.save(event);                                            // line 37
 
        // Publish event "dat ve thanh cong" TRUOC KHI commit
        kafka.send("ticket.booked", eventId.toString(),                // line 40
                "{\"ticketId\":" + ticket.getId() + ",\"userId\":" + userId + "}"); // line 41
 
        return new TicketResult(ticket.getId(), "BOOKED");
    }
 
    @Transactional(readOnly = true)                                    // line 46
    public int getRemainingTickets(Long eventId) {                     // line 47
        String key = "flash:sale:" + eventId + ":remaining";
        String val = redis.opsForValue().get(key);
        if (val != null) return Integer.parseInt(val);
        Event event = events.findById(eventId).orElseThrow();
        return event.getRemainingTickets();
    }
}
 
@Entity
public class Event {
    @Id private Long id;
    private String name;
    private int totalTickets;
    private int remainingTickets;   // no @Version
    // getters/setters
}
 
@Entity
public class Ticket {
    @Id @GeneratedValue private Long id;
    private Long eventId;
    private Long userId;
    private LocalDateTime bookedAt;
    @Version private Long version;   // optimistic lock
    // getters/setters
}
` },
    { name: 'TicketServiceTest.java', lang: 'java', content: `@SpringBootTest
class TicketServiceTest {
 
    @Autowired TicketService service;
    @MockBean TicketRepository tickets;
    @MockBean EventRepository events;
    @MockBean RedisTemplate<String, String> redis;
    @MockBean KafkaTemplate<String, String> kafka;
 
    @Test
    void bookFlashSale_happyPath() {
        when(events.findById(1L)).thenReturn(Optional.of(new Event(1L, "Concert", 1000, 1000)));
        when(tickets.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(redis.opsForValue().get(anyString())).thenReturn("1000");
        when(redis.opsForValue().decrement(anyString())).thenReturn(999L);
 
        TicketResult result = service.bookFlashSale(1L, 100L);
 
        assertThat(result.status()).isEqualTo("BOOKED");
        verify(tickets).save(any());
        verify(events).save(any());
        verify(kafka).send(anyString(), anyString(), anyString());
    }
 
    @Test
    void bookFlashSale_soldOut() {
        when(redis.opsForValue().get(anyString())).thenReturn("0");
        when(events.findById(1L)).thenReturn(Optional.of(new Event(1L, "Concert", 1000, 0)));
 
        TicketResult result = service.bookFlashSale(1L, 100L);
 
        assertThat(result.status()).isEqualTo("SOLD_OUT");
        verify(tickets, never()).save(any());
    }
}
` },
  ],
  questions: [
    'Liet ke cac van de ban se comment tren PR, xep theo muc do (blocker / major / minor). Moi van de: dong code, vi sao sai, hau qua tren production.',
    'Viet lai TicketService.bookFlashSale() cho dung (atomic DB update, pessimistic lock hoac Redis Lua script, idempotency/unique constraint, publish event SAU commit, retry optimistic lock) va giai thich lua chon.',
    'Ban yeu cau them test / kiem tra nao truoc khi approve? Ban se viet comment review cho tac gia the nao?',
  ],
  hints: [
    'Doc theo thu tu rui ro: sai so luong ve (check-then-act, synchronized chi hieu luc 1 pod) -> transaction van de (publish event truoc commit) -> optimistic lock bat exception ma khong retry -> mot user dat nhieu ve (khong unique constraint). 4 pod: synchronized khong chong race giua pod. @Version bat OptimisticLockException nhung code tra ve 500 khong retry. Kafka send truoc commit -> event duoc publish nhung transaction rollback -> inconsistency.',
    'Giai phap chinh xac: 1) Atomic DB: \`UPDATE events SET remaining_tickets = remaining_tickets - 1 WHERE id = ? AND remaining_tickets > 0\` tra ve row count (0 = het ve). 2) Pessimistic lock: `SELECT ... FOR UPDATE` tren Event. 3) Redis Lua script (atomic DECR + check). 4) Unique constraint (userId, eventId) tren bang Ticket. 5) @TransactionalEventListener(phase = AFTER_COMMIT) de publish event. 6) Retry template voi backoff cho OptimisticLockException.',
    'So sanh: Atomic DB update don gian, khong lock, hieu cao (1 round-trip). Pessimistic lock seq scan + lock row, cham hon. Redis Lua script rat nhanh nhung can cap nhat DB async (eventual consistency). Unique constraint la rung chuoi cuoi cung. Ket hop: Redis Lua de filter nhanh + atomic DB update de dam bao chinh xac + unique constraint de nguoc lai.',
  ],
  answer: `**Tóm tắt:** PR có 4 blocker: check-then-act trên Redis/DB (race condition qua 4 pod: over-selling, mất vé), synchronized chỉ hiệu lực trong 1 pod (4 pod vẫn race nếu dùng), publish Kafka event TRƯỚC commit (rollback -> inconsistency), không có unique constraint (userId, eventId) -> một user đặt được nhiều vé. Có 2 major: OptimisticLockException bắt được nhưng trả về 500 không retry, Event entity thiếu @Version (lost update trên remainingTickets). Có 1 minor: test Mockito không bắt được lỗi concurrency/transaction thực tế. Không approve; đề xuất bạn sửa và test integration.
 
### Các vấn đề theo mức độ
 
| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Service 16-19, 28 | Check-then-act: đọc Redis remaining, kiểm tra > 0, sau đó decrement | **Race condition**: 5.000 req/s đọc cùng giá trị 1000, đều giảm -> over-selling (bán quá 1.000 vé) hoặc mất vé |
| Blocker | Service 11-12 | @Transactional trên bookFlashSale nhưng logic check-then-act ngoài DB | Transaction không bao gồm check Redis -> không thể rollback nếu lỗi sau decrement |
| Blocker | Service 46 | @Transactional(readOnly = true) trên getRemainingTickets **nhưng method này không được gọi để ghi** (ok), tuy nhưng **bookFlashSale không có readOnly** -> vấn đề nhỏ hơn. Vấn đề thật: **bookFlashSale có @Transactional nhưng gọi kafka.send TRONG transaction** | Kafka send trước commit -> event được publish, sau đó transaction rollback (vì lỗi DB) -> **inconsistency: hệ thống khác nhận event đã đặt vé mà DB không có vé** |
| Blocker | Service 40-41 | kafka.send() TRONG @Transactional (trước commit) | Publish event trước commit -> nếu rollback sau đó, event đã bay đi -> **dữ liệu không đồng bộ giữa hệ thống** |
| Blocker | PR Notes / Ticket entity | Không có **unique constraint (userId, eventId)** trên bảng Ticket | Một user gọi API nhiều lần (hoặc retry) -> lưu nhiều Ticket cùng eventId/userId -> **đặt được nhiều vé** |
| Major | Ticket entity | Event entity **thiếu @Version** trên remainingTickets | Cập nhật remainingTickets bằng {{event.setRemainingTickets(...) + save()}} -> lost update khi đồng thời (check-then-act trên DB fallback) |
| Major | Service 35-37 / Exception handling | @Version trên Ticket bắt OptimisticLockException nhưng **không có retry logic** | Race condition trên Ticket -> ném OptimisticLockException -> trả về 500 cho user -> **user thất bại mà vé còn lại vẫn có** |
| Minor | Test | Unit test Mockito mock Redis/DB/Kafka -> **không bắt được lỗi concurrency, transaction, race condition thực tế** | CI xanh nhưng production sai số lượng vé |
 
### Bạn sửa đề xuất
 
**Phương án 1: Atomic DB update (khuyến nghị cho chính xác cao, đơn giản):**
 
~~~java
@Service
@RequiredArgsConstructor
public class TicketService {
 
    private final JdbcTemplate jdbc;
    private final TicketRepository tickets;
    private final KafkaTemplate<String, String> kafka;
    private final RedisTemplate<String, String> redis;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public TicketResult bookFlashSale(Long eventId, Long userId) {
        // 1. Atomic DB update: chỉ giảm nếu remaining_tickets > 0, trả về số dòng bị ảnh hưởng
        int updated = jdbc.update(
            "UPDATE events SET remaining_tickets = remaining_tickets - 1 " +
            "WHERE id = ? AND remaining_tickets > 0",
            eventId
        );
        if (updated == 0) {
            return new TicketResult(null, "SOLD_OUT");
        }

        // 2. Lưu Ticket (unique constraint (user_id, event_id) sẽ chống duplicate)
        Ticket ticket = new Ticket(eventId, userId);
        try {
            tickets.saveAndFlush(ticket);   // flush để bắt unique constraint violation ngay
        } catch (DataIntegrityViolationException e) {
            // User đã đặt vé -> rollback transaction, remaining_tickets đã giảm -> cần compensate
            // Đề phòng: kiểm tra trước khi save (SELECT 1 FROM tickets WHERE user_id=? AND event_id=? FOR UPDATE)
            throw new DuplicateBookingException("User đã đặt vé cho sự kiện này");
        }

        // 3. Gửi event sau commit (nếu transaction rollback, Kafka không được gửi)
        eventPublisher.publishEvent(new TicketBookedEvent(ticket));

        // 4. Cập nhật Redis cache (async, eventual consistency OK)
        String key = "flash:sale:" + eventId + ":remaining";
        redis.opsForValue().decrement(key);

        return new TicketResult(ticket.getId(), "BOOKED");
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publishBookingEvent(TicketBookedEvent event) {
        Ticket ticket = event.getTicket();
        kafka.send("ticket.booked", ticket.getEventId().toString(),
                "{"ticketId":" + ticket.getId() + ","userId":" + ticket.getUserId() + "}");
    }

    public static class TicketBookedEvent extends ApplicationEvent {
        private final Ticket ticket;

        public TicketBookedEvent(Ticket ticket) {
            super(ticket);
            this.ticket = ticket;
        }

        public Ticket getTicket() {
            return ticket;
        }
    }
}
~~~
 
**Phương án 2: Redis Lua script (tốc độ cao) + DB async reconcile:**
 
~~~java
// Lua script: DECR nếu remaining > 0, trả về remaining mới (hoặc -1 nếu hết)
private static final String LUA_BOOK = """
    local key = KEYS[1]
    local remaining = tonumber(redis.call('GET', key) or '0')
    if remaining <= 0 then return -1 end
    local newVal = redis.call('DECR', key)
    return newVal
    """;
 
@Transactional
public TicketResult bookFlashSale(Long eventId, Long userId) {
    String key = "flash:sale:" + eventId + ":remaining";
    Long remaining = redis.execute(new DefaultRedisScript<>(LUA_BOOK, Long.class), List.of(key));
 
    if (remaining == -1) {
        return new TicketResult(null, "SOLD_OUT");
    }
 
    // Lưu Ticket (unique constraint chống duplicate)
    Ticket ticket = new Ticket(eventId, userId);
    try {
        tickets.saveAndFlush(ticket);
    } catch (DataIntegrityViolationException e) {
        // Compensate: increment lại Redis (best effort)
        redis.opsForValue().increment(key);
        throw new DuplicateBookingException("User đã đặt vé");
    }
 
    return new TicketResult(ticket.getId(), "BOOKED");
}
 
// Worker riêng (Scheduler @Scheduled mỗi 30s) đồng bộ Redis -> DB:
// UPDATE events SET remaining_tickets = ? WHERE id = ? (lấy từ Redis)
~~~
 
**Phương án 3: Pessimistic lock (SELECT ... FOR UPDATE) - dùng khi cần logic phức tạp trong transaction:**
 
~~~java
@Transactional
public TicketResult bookFlashSale(Long eventId, Long userId) {
    // Khóa dòng Event để check + giảm remaining
    Event event = events.findByIdForUpdate(eventId).orElseThrow(); // SELECT ... FOR UPDATE
    if (event.getRemainingTickets() <= 0) {
        return new TicketResult(null, "SOLD_OUT");
    }
    event.setRemainingTickets(event.getRemainingTickets() - 1);
    events.save(event);
 
    // Unique constraint chống duplicate user
    Ticket ticket = new Ticket(eventId, userId);
    tickets.saveAndFlush(ticket);
 
    return new TicketResult(ticket.getId(), "BOOKED");
}
 
// Event entity cần @Version để JPA khóa tối ưu (optimistic) hoặc FOR UPDATE (pessimistic)
@Entity
public class Event {
    @Id private Long id;
    private String name;
    private int totalTickets;
    private int remainingTickets;
    @Version private Long version;   // BẮT BUỘC cho optimistic lock
    // getters/setters
}
 
@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Event e WHERE e.id = :id")
    Optional<Event> findByIdForUpdate(@Param("id") Long id);
}
~~~
 
**Cấu hình chung bắt buộc:**
- **Unique constraint**: {{ALTER TABLE tickets ADD CONSTRAINT uk_ticket_user_event UNIQUE (user_id, event_id);}}
- **Event @Version**: Bắt buộc cho optimistic lock JPA.
- **Publish event SAU commit**: Dùng {{@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)}} hoặc **Outbox pattern** (lưu event vào bảng outbox trong cùng transaction, worker đọc outbox -> publish Kafka).
- **Retry OptimisticLockException**: Dùng {{RetryTemplate}} với {{ExponentialBackOffPolicy}} (max 3 lần, initialInterval=50ms) cho các vấn đề optimistic lock.
- **Idempotency key**: Client gửi header {{Idempotency-Key}} (userId:eventId:requestId), server lưu và kiểm tra trước khi xử lý.
 
### Test cần thêm trước khi approve
 
- **Integration test Testcontainers PostgreSQL + Redis + Kafka (Testcontainers Kafka)**: 500 thread gọi cùng lúc bookFlashSale(1L, userId) -> verify tổng số vé BOOKED = 1000, không over-selling, không user nào đặt được > 1 vé.
- **Test unique constraint**: Gọi 2 lần cùng userId/eventId -> lần 2 trả DuplicateBookingException, tổng vé = 1.
- **Test sold out**: Gọi 1.001 lần -> 1.000 BOOKED, 1 SOLD_OUT.
- **Test event publish sau commit**: Mock Kafka, verify kafka.send CHỈ gọi sau khi transaction commit (sử dụng TransactionSynchronizationManager hoặc verify AFTER_COMMIT listener).
- **Test OptimisticLockException retry**: Mock repository ném OptimisticLockException 2 lần sau đó thành công -> verify retry 3 lần trả về BOOKED.
- **Test Redis Lua script atomic**: Chạy 5.000 req/s vào Redis Lua -> verify DECR atomic, không over-decrement.
- **Load test k6/JMeter**: 5.000 req/s sustained 30s -> verify p99 < 200ms, 0 error, số vé chính xác 1000.
- **Chaos test**: Kill DB giữa chưa commit -> verify event KHÔNG được publish (AFTER_COMMIT).
 
### Cách viết comment review
 
- Blocker: "check-then-act trên Redis (đọc remaining, kiểm tra, decrement) -> race condition 5.000 req/s over-selling. **Bắt buộc** dùng atomic operation: DB {{UPDATE ... WHERE remaining > 0}} trả row count, HOẶC Redis Lua script DECR+check atomic."
- Blocker: "kafka.send() TRONG @Transactional trước commit -> event publish nhưng rollback sau đó -> inconsistency. Di chuyển publish sang {{@TransactionalEventListener(phase = AFTER_COMMIT)}} hoặc Outbox pattern."
- Blocker: "Không có unique constraint (userId, eventId) trên bảng Ticket -> một user đặt nhiều vé. **Thêm unique constraint** là rung chuối cuối cùng."
- Blocker: "synchronized chỉ hiệu lực 1 pod, 4 pod vẫn race. Xóa synchronized, dùng atomic DB / Redis Lua."
- Blocker: "@Transactional(readOnly=true) trên getRemainingTickets OK, nhưng bookFlashSale gọi kafka.send trong transaction -> vi phạm transaction boundary."
- Major: "Event entity thiếu @Version -> lost update trên remainingTickets. Thêm @Version."
- Major: "OptimisticLockException bắt được nhưng không retry -> user nhận 500. Thêm RetryTemplate (max 3, backoff 50ms) cho optimistic lock."
- Minor: "Unit test Mockito không bắt được lỗi concurrency. Yêu cầu integration test Testcontainers + k6 load test."
 
> Senior tip: **Flash sale / limited inventory** - 4 chốt chuột: 1) **Atomic operation là vua**: {{UPDATE ... SET remaining = remaining - 1 WHERE remaining > 0}} (DB) hoặc Redis Lua {{DECR + check}} - KHÔNG BAO GIỜ check-then-act. 2) **Unique constraint là rung chuối cuối cùng** trên (userId, eventId) - DB luôn chính xác. 3) **Publish event SAU commit** (AFTER_COMMIT listener / Outbox) - không bao giờ publish trong transaction. 4) **Retry với backoff** cho OptimisticLockException / Deadlock. Mình từng xử lý sự cố flash sale 10.000 vé, dev dùng check-then-act Redis + synchronized -> over-selling 2.300 vé, phần tiền hoàn trả mất 2 tuần. Từ đó, quy tắc "atomic DB update + unique constraint + after-commit event" thành tiêu chuẩn bắt buộc cho mọi PR ticketing.`,
  rubric: [
    'Chi ra check-then-act tren Redis/DB -> race condition over-selling, de xuat atomic DB update hoac Redis Lua script',
    'Chi ra synchronized chi hieu luc 1 pod (4 pod race) -> xoa synchronized, dung atomic operation',
    'Chi ra @Transactional(readOnly=true) khong phai van de chinh, nhung bookFlashSale goi kafka.send TRONG transaction -> publish truoc commit -> inconsistency, de xuat AFTER_COMMIT listener / Outbox',
    'Chi ra khong co unique constraint (userId, eventId) -> mot user dat nhieu ve, bat buoc them unique constraint',
    'Chi ra Event thieu @Version -> lost update remainingTickets, them @Version',
    'Chi ra OptimisticLockException khong retry -> user nhan 500, de xuat RetryTemplate voi backoff',
    'De xuat ban sua: atomic DB update (phuong an 1) + unique constraint + AFTER_COMMIT event + @Version + retry',
    'De xuat test: integration test 500 thread, unique constraint test, sold out test, event publish test, retry test, load test 5k req/s',
  ],
  tags: ['code-review', 'flash-sale', 'concurrency', 'atomic-update', 'redis-lua', 'optimistic-lock', 'pessimistic-lock', 'unique-constraint', 'transactional-event-listener', 'outbox-pattern', 'kafka', 'idempotency', 'retry', 'pull-request'],
},
{
  id: 'lab-review-008',
  category: 'review',
  title: 'PR "Thêm cache Redis cho trang chi tiết sản phẩm"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Catalog** của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7, 3 pod sau load balancer). Trang chi tiết sản phẩm đang chậm (p95 khoảng 480 ms, phần lớn thời gian truy vấn PostgreSQL), một dev mid mở PR thêm **cache Redis** bằng Spring Cache. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; trang sản phẩm có cả tiếng Việt và tiếng Anh, giá thay đổi thường xuyên trong các đợt khuyến mãi.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phỏng vấn phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (sai dữ liệu người dùng nhìn thấy, lỗi khi chạy thật) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7208.md', lang: 'text', content: `PR #7208  perf(product): add Redis cache for product detail page
Author: tuan.le   Reviewers: you, lead.minh   Base: release/2026.12

## What
- ProductService.getProduct(productId, locale): tra trang chi tiet san pham co cache Redis
- @Cacheable(value = "product", key = "#productId") tren method load du lieu
- ProductService.updatePrice(): cap nhat gia trong PostgreSQL
- application.yml: spring.cache.type=redis

## Why
- Trang chi tiet san pham p95 = 480 ms, ~70% thoi gian o DB query.
- Luu luong: ~8.000 request/phut gio cao diem; catalog co ~42.000 san pham.
- Gia thay doi nhieu lan trong ngay trong dot khuyen mai (flash sale, voucher).

## Notes
- CI xanh: unit test mock repository, goi getProduct() 1 lan, assert dung san pham.
- Local test voi Postman (1 user, tieng Viet): phan hoi nhanh hon.
- Chua co so lieu hit rate; chua test voi locale tieng Anh.` },
    { name: 'ProductService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository products;          // Spring Data JPA

    public Product getProduct(Long productId, Locale locale) {          // line 10
        return loadLocalized(productId);                                // line 11
    }

    @Cacheable(value = "product", key = "#productId")                   // line 14
    private Product loadLocalized(Long productId) {                     // line 15
        Product product = products.findById(productId)                  // line 16
                .orElseThrow(() -> new ProductNotFoundException(productId));
        String lang = LocaleContextHolder.getLocale().toLanguageTag();  // line 18
        product.getTranslations().forEach(t -> {                        // line 19
            if (t.getLocale().equals(lang)) {                           // line 20
                product.setDisplayName(t.getName());                    // line 21
            }
        });
        return product;                                                 // line 24
    }

    @Cacheable(value = "product", key = "#productId")                   // line 27
    public Product getProductById(Long productId) {                     // line 28
        return products.findById(productId)                             // line 29
                .orElseThrow(() -> new ProductNotFoundException(productId));
    }

    @Transactional                                                       // line 33
    public Product updatePrice(Long productId, BigDecimal newPrice) {   // line 34
        Product product = products.findById(productId)                  // line 35
                .orElseThrow(() -> new ProductNotFoundException(productId));
        if (newPrice.signum() <= 0) {                                   // line 37
            throw new IllegalArgumentException("price must be positive");
        }
        product.setPrice(newPrice);                                     // line 40
        return products.save(product);                                  // line 41
        // khong co dong nao xoa/doi cache "product" o day             // line 42
    }

    @Transactional(readOnly = true)                                      // line 45
    public List<Product> listByCategory(Long categoryId) {               // line 46
        return products.findByCategoryId(categoryId);                    // line 47
    }
}

// Controller tra thang entity Product ve client (khong dung DTO):    // line 51
//   @GetMapping("/{id}") Product detail(@PathVariable Long id,
//          @RequestParam Locale locale) {
//       return service.getProduct(id, locale);                        // line 54
//   }` },
    { name: 'Product.java', lang: 'java', content: `@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)    // line 7
    private Long id;

    private String sku;                                    // line 10
    private BigDecimal price;
    private String currency;
    private String displayName;                            // ten da dich, gan o service

    @ManyToOne(fetch = FetchType.LAZY)                     // line 15
    private Category category;

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY, cascade = CascadeType.ALL)  // line 18
    private List<ProductTranslation> translations = new ArrayList<>();

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY)   // line 21
    private List<Review> reviews = new ArrayList<>();

    // getters/setters omited o day de ngan gon
    public Long getId() { return id; }                     // line 25
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public List<ProductTranslation> getTranslations() { return translations; }
    public Category getCategory() { return category; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
}

@Entity
@Table(name = "categories")
class Category {                                           // line 36
    @Id private Long id;
    private String name;

    @OneToMany(mappedBy = "category", fetch = FetchType.LAZY)  // line 40
    private List<Product> products = new ArrayList<>();        // vong lap: Product -> Category -> products -> Product
}

@Entity
@Table(name = "product_translations")
class ProductTranslation {                                 // line 45
    @Id private Long id;
    private String locale;                                 // "vi-VN", "en-US"
    private String name;
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)                     // line 51
    private Product product;                               // vong lap: Product -> translations -> product
}` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  cache:
    type: redis                        # line 4
    redis:
      use-key-prefix: true             # line 6
      # time-to-live chua cau hinh     # line 7
      cache-null-values: true          # line 8
  data:
    redis:
      host: redis.internal             # line 11
      port: 6379
      timeout: 2000ms                  # line 13
  datasource:
    url: jdbc:postgresql://postgres:5432/catalog
    username: catalog_user
    password: \${DB_PASSWORD}          # line 17

logging:
  level:
    org.springframework.cache: DEBUG   # line 21

# Ghi chu PR: chua co bean RedisCacheManager tuy chinh,
# chua co CacheErrorHandler fallback khi Redis down.

server:
  port: 8080
  shutdown: graceful
  tomcat:
    threads:
      max: 200
      min-spare: 20
    connection-timeout: 20000

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  endpoint:
    health:
      show-details: when-authorized` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần cache cho trang sản phẩm cho đúng (hiệu lực của @Cacheable, khoá cache theo ngôn ngữ, DTO thay vì entity, thời gian sống TTL, xoá cache khi đổi giá) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: người dùng nhìn thấy sai dữ liệu (sai ngôn ngữ, sai giá) → lỗi nặng khi serialize → cache không bao giờ có hiệu lực. @Cacheable đặt trên method private và lời gọi loadLocalized() từ getProduct() trong cùng class có đi qua proxy Spring không?',
    'Khoá cache hiện tại chỉ gồm productId, còn dữ liệu nào khác phụ thuộc vào tham số nào nữa (locale)? Khi đọc entity từ Redis thì Hibernate session còn mở không, còn truy cập được quan hệ LAZY không? Jackson đi vòng Product → Category → products → Product thì sao?',
    'Giá đổi ở updatePrice() thì ai xoá bản sao cũ trong Redis? application.yml chưa đặt time-to-live nghĩa là mục cache sống bao lâu? Redis tạm thời down thì trang sản phẩm trả lỗi hay vẫn đọc được PostgreSQL?',
  ],
  answer: `**Tóm tắt:** PR có 5 blocker: @Cacheable không có hiệu lực (method private + self-invocation), khoá cache thiếu locale nên người dùng tiếng Việt có thể nhận bản tiếng Anh, cache thẳng entity JPA có quan hệ LAZY nên đọc từ Redis dễ ném LazyInitializationException, Jackson serialize vòng lặp Product ↔ Category/Translation dễ StackOverflowError, và đổi giá mà không xoá cache nên khách thấy giá cũ vô thời hạn. Thêm 2 major: không đặt TTL trong cấu hình và không có phương án dự phòng khi Redis down. Không approve; đề xuất bản sửa dùng DTO và test tích hợp cụ thể.

### Giải thích thuật ngữ cho người mới

- **Redis** là một kho lưu dữ liệu dạng key–value chạy trên RAM: nghĩ như một tủ hồ sơ đặt ngay cạnh ứng dụng, tra một cái là thấy ngay thay vì phải lục kho PostgreSQL ở xa. Vì nằm trên RAM nên đọc rất nhanh (thường dưới 1 ms trong mạng nội bộ), nhưng dữ liệu có thể bị mất khi tiến trình khởi động lại nếu không cấu hình lưu bền — vì vậy Redis ở đây chỉ là **cache**, bản gốc vẫn là PostgreSQL.
- **Cache** là bản sao tạm của dữ liệu đắt đỏ để đọc lại nhanh. Đánh đổi của cache luôn là: bản sao có thể **cũ hơn** bản gốc, nên phải có quy tắc hết hạn (TTL) và xoá khi bản gốc thay đổi.
- **Proxy trong Spring** là một lớp bọc bên ngoài bean do Spring tự tạo. Khi request đi vào từ bên ngoài (controller gọi service), Spring cho request qua lớp bọc này để chèn thêm hành vi như transaction hay cache. Nếu method tự gọi method khác trong **cùng một class**, lời gọi không đi qua lớp bọc, nên annotation bị bỏ qua — hiện tượng này gọi là **self-invocation**.
- **JPA entity** là class Java ánh xạ một bảng dữ liệu, ví dụ class Product ứng với bảng products. Quan hệ đánh dấu LAZY nghĩa là "chỉ tải khi thật sự cần truy cập"; muốn tải thì phải có một phiên làm việc với cơ sở dữ liệu (Hibernate session) đang mở.
- **DTO** (data transfer object) là class chỉ chứa đúng các trường cần gửi ra ngoài, không chứa quan hệ vòng lặp, không gắn với cơ sở dữ liệu. Ví dụ đời thường: DTO giống tờ phiếu tóm tắt gồm tên, giá, ngôn ngữ — thay vì đưa cả cuốn sổ tay gốc cho khách xem.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ProductService 14–17 | @Cacheable trên method **private** và được gọi từ getProduct() trong cùng class (self-invocation): lời gọi không qua proxy Spring nên annotation bị bỏ qua | Cache không bao giờ hoạt động: mỗi request vẫn đánh PostgreSQL, PR không đạt mục tiêu hiệu năng; test mock không bắt được vì mock đi đường khác |
| Blocker | ProductService 14, 27 | Khoá cache chỉ là productId, **thiếu locale** trong khi tên sản phẩm phụ thuộc ngôn ngữ đang chọn | Người dùng mở trang tiếng Anh trước thì bản tiếng Anh được cache; người dùng tiếng Việt vào sau nhận tên tiếng Anh (và ngược lại) — sai dữ liệu hiển thị hàng loạt |
| Blocker | Product.java 15, 18, 21 | Cache thẳng entity JPA có quan hệ LAZY (category, translations, reviews): khi đọc lại từ Redis, không còn Hibernate session đang mở | Truy cập quan hệ LAZY ngoài session ném LazyInitializationException: trang sản phẩm trả lỗi 500 dù dữ liệu trong PostgreSQL hoàn toàn bình thường |
| Blocker | Product.java 18–21, 40, 51 | Quan hệ hai chiều Product → Category → products → Product và Product → translations → product, không có @JsonIgnore hay DTO | Jackson serialize vòng lặp vô hạn cho đến StackOverflowError; request tốn CPU, bộ nhớ phình nhanh, pod có thể bị giết khi nhiều request cùng lúc |
| Blocker | ProductService 33–42 | updatePrice() đổi giá trong PostgreSQL nhưng **không xoá cache** (thiếu @CacheEvict hoặc xoá thủ công) | Khách tiếp tục thấy giá cũ sau khuyến mãi: đơn hàng theo giá cũ, tranh chấp và thiệt hại tiền trực tiếp |
| Major | application.yml 7 | Chưa đặt spring.cache.redis.time-to-live: mục cache **không bao giờ hết hạn** | Ngay cả khi có nơi xoá sót, dữ liệu cũ sống mãi; bộ nhớ Redis phình theo số sản phẩm, và sai lệch kéo dài không có điểm dừng |
| Major | application.yml (thiếu) | Không cấu hình CacheErrorHandler/fallback: Redis tạm thời down hoặc timeout | Lỗi cache lan thành lỗi trang: người dùng nhận 500 trong khi PostgreSQL vẫn khoẻ — cache lẽ ra phải là lớp đệm vô hình, hỏng thì bỏ qua và đọc trực tiếp DB |
| Minor | ProductService 19–24 | Service **sửa trực tiếp entity** (setDisplayName) rồi trả/thêm vào cache | Entity bị thay đổi cấu trúc tuỳ ngữ cảnh ngôn ngữ; caller sửa danh sách translations sẽ làm bẩn dữ liệu dùng chung — DTO bất biến (record) sẽ tránh được |

### Bản sửa đề xuất

~~~java
public record ProductView(Long id, String name, BigDecimal price, String currency, String locale, String categoryName) {}
@Service @RequiredArgsConstructor
public class ProductService {
    private final ProductRepository products;
    private final CacheManager cacheManager;
    @Cacheable(value = "product", key = "'p:' + #locale.toLanguageTag() + ':' + #productId")
    public ProductView getProduct(Long productId, Locale locale) {
        Product p = products.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException(productId));
        String name = p.getTranslations().stream()          // trong transaction/session
                .filter(t -> t.getLocale().equals(locale.toLanguageTag()))
                .map(ProductTranslation::getName)
                .findFirst().orElse(p.getSku());
        return new ProductView(p.getId(), name, p.getPrice(), p.getCurrency(), locale.toLanguageTag(), p.getCategory().getName());
    }
    @Transactional
    public ProductView updatePrice(Long productId, BigDecimal newPrice, Locale locale) {
        Product p = products.findById(productId).orElseThrow();
        p.setPrice(newPrice);
        products.save(p);
        var cache = cacheManager.getCache("product");
        List.of(Locale.forLanguageTag("vi-VN"), Locale.forLanguageTag("en-US"))
                .forEach(l -> cache.evict("p:" + l.toLanguageTag() + ":" + productId));
        return getProduct(productId, locale);               // nạp lai gia moi vao cache
    }
}
~~~

- @Cacheable đặt trên method **public** của bean được gọi từ bên ngoài (đi qua proxy). Nếu buộc phải gọi nội bộ, tách method cache sang bean khác hoặc tự tiêm proxy của chính mình bằng @Lazy — cách gọn nhất là method public như trên và controller gọi thẳng method đó.
- Khoá cache phải chứa **mọi tham số làm thay đổi kết quả**: productId cộng locale. Thiếu một tham số là hai người dùng khác nhau dùng chung một bản sao.
- Cache DTO (record bất biến, không quan hệ hai chiều, không LAZY) thay vì entity: DTO serialize an toàn bằng Jackson, đọc từ Redis không cần Hibernate session, và caller không sửa được dữ liệu trong cache.
- Thêm bean RedisCacheManager đặt time-to-live, ví dụ 10 phút cho giá sản phẩm: cấu hình bằng defaultCacheConfig().entryTtl(Duration.ofMinutes(10)) kèm bộ serialize Jackson cho DTO. TTL là chốt an toàn cuối: kể cả quên xoá ở một đường ghi nào đó, dữ liệu cũ cũng tự hết hạn.
- updatePrice() phải **evict mọi biến thể ngôn ngữ** của sản phẩm đó sau khi lưu DB (vòng lặp các locale đang hỗ trợ ở trên), hoặc đơn giản hơn là xoá toàn bộ cache product khi đổi giá hàng loạt. Thứ tự đúng là lưu DB trước, xoá cache sau; các request tiếp theo sẽ nạp giá mới.
- Đăng ký CacheErrorHandler bỏ qua lỗi Redis (log cảnh báo rồi đọc trực tiếp PostgreSQL) để cache hỏng không làm sập trang.

### Test cần thêm trước khi approve

- **Integration test với Redis thật (Testcontainers)**: gọi getProduct() hai lần cùng productId và locale, đếm số lần repository bị gọi — phải đúng 1 lần ở lần đầu, lần hai lấy từ cache. Test này bắt được lỗi private/self-invocation mà unit test mock không bắt được.
- **Test locale**: gọi với Locale vi-VN rồi en-US cho cùng sản phẩm, assert hai tên khác nhau và repository bị gọi 2 lần (hai khoá cache khác nhau).
- **Test đổi giá**: cache giá cũ, gọi updatePrice(), gọi lại getProduct() — phải thấy giá mới, không phải giá cũ.
- **Test serialize**: serialize DTO bằng đúng cấu hình Jackson của Redis và đọc lại, assert không StackOverflowError và không LazyInitializationException.
- **Test TTL**: đặt TTL ngắn (1 giây) trong test, chờ hết hạn, assert lần gọi tiếp theo đọc lại từ DB.
- **Test Redis down**: dừng Redis tạm thời, assert getProduct() vẫn trả dữ liệu đúng từ PostgreSQL (chậm hơn nhưng không lỗi 500).

### Cách viết comment review
- Blocker: "loadLocalized() là private và được getProduct() gọi cùng class nên @Cacheable không qua proxy, cache không bao giờ chạy. Đặt @Cacheable trên method public getProduct() như bản sửa attached."
- Blocker: "Key hiện tại chỉ có productId, thiếu locale: user en vào trước thì user vi nhận tên tiếng Anh. Đề xuất key gồm locale như bản sửa."
- Blocker: "Cache entity có quan hệ LAZY và vòng lặp hai chiều: đọc từ Redis không còn session, Jackson đi vòng Product → Category → products. Đề xuất cache DTO record phẳng như bản sửa."
- Blocker: "updatePrice() không evict cache nên khách thấy giá cũ vô thời hạn. Thêm evict mọi locale sau khi lưu DB (đã có mẫu code)."
- Major: "application.yml chưa đặt time-to-live nên mục cache không hết hạn. Thêm bean RedisCacheManager với entryTtl khoảng 10 phút."
- Khen phần làm tốt (validate giá dương, tách method rõ ràng) và đề nghị pair 20 phút về cơ chế proxy của Spring Cache trước khi sửa tiếp.

> Senior tip: Khi review bất kỳ PR nào gắn @Cacheable, mình kiểm tra 4 điểm theo thứ tự: annotation có qua proxy không (method public, không self-invocation), khoá có đủ mọi tham số ảnh hưởng kết quả không, giá trị cache là DTO phẳng hay entity dính LAZY/vòng lặp, và đường ghi có evict kèm TTL làm chốt an toàn không. Phần lớn sự cố cache trên production mình xử lý (sai ngôn ngữ, sai giá, lỗi 500 lúc nửa đêm) đều nằm trong một trong bốn điểm này — và unit test mock repository hầu như không bắt được điểm nào.`,
  rubric: [
    'Chỉ ra @Cacheable không có hiệu lực vì method private và self-invocation (gọi loadLocalized trong cùng class), đề xuất đặt trên method public đi qua proxy',
    'Chỉ ra khoá cache thiếu locale nên người dùng các ngôn ngữ nhận nhầm bản dịch của nhau, đề xuất key gồm locale',
    'Chỉ ra cache entity JPA có quan hệ LAZY nên đọc từ Redis ném LazyInitializationException, đề xuất cache DTO record thay vì entity',
    'Chỉ ra serialize Jackson vòng lặp Product ↔ Category/Translation gây StackOverflowError',
    'Chỉ ra updatePrice không evict cache nên khách thấy giá cũ, đề xuất evict mọi locale sau khi lưu DB',
    'Chỉ ra thiếu TTL trong cấu hình Redis cache nên dữ liệu cũ sống vô thời hạn, đề xuất đặt time-to-live',
    'Đề xuất test tích hợp với Redis thật: hit cache, cách ly locale, đổi giá, TTL, Redis down vẫn đọc được từ DB',
  ],
  tags: ['code-review', 'redis', 'spring-cache', 'cacheable', 'self-invocation', 'proxy', 'locale', 'jpa', 'lazy-initialization', 'jackson', 'serialization', 'ttl', 'cache-eviction', 'dto', 'pull-request'],
},
{
  id: 'lab-review-009',
  category: 'review',
  title: 'PR "Job đối soát cuối ngày bằng @Scheduled"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Finance** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod sau load balancer, container chạy múi giờ mặc định UTC). Mỗi đêm lúc 1 giờ, hệ thống cần đối soát số dư ví với sổ cái giao dịch của ngày hôm trước: dòng nào khớp thì thôi, dòng nào lệch thì tạo bút toán điều chỉnh và ghi nhận kết quả. Một dev mid mở PR thêm job này bằng @Scheduled. CI xanh (unit test pass với vài dòng dữ liệu mẫu). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; bảng sổ cái hiện có khoảng 2 triệu dòng, job chạy thực tế ước tính 40 phút.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phỏng vấn phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (sai tiền, chạy trùng, sập bộ nhớ) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7219.md', lang: 'text', content: `PR #7219  feat(finance): add daily reconciliation job with @Scheduled
Author: hieu.pham   Reviewers: you, lead.lan   Base: release/2026.12

## What
- ReconciliationJob.runDailyReconciliation(): chay 01:00 hang ngay, doi soat so du vi voi so cai
- @Transactional bao toan bo job de dam bao "all or nothing"
- findAll() nap toan bo ledger_entries (khoang 2 trieu dong) vao bo nho, doi chieu trong RAM
- Bat khop thi tao but toan dieu chinh qua ReconciliationService
- Ghi ReconciliationRun trang thai DONE kem so dong khop/lech

## Why
- Ke toan can ket qua doi soat truoc 8:00 sang de khoa so cuoi ngay.
- Bang ledger_entries hien co ~2.000.000 dong, tang ~120.000 dong/ngay.
- Uoc tinh job chay ~40 phut tren staging.

## Notes
- CI xanh: unit test voi 10 dong mau, mock repository.
- Da test local 1 pod: chay dung, so lieu khop.
- Chua them thu vien khoa phan tan; chua cau hinh mui gio.` },
    { name: 'ReconciliationJob.java', lang: 'java', content: `@Component
@RequiredArgsConstructor
public class ReconciliationJob {

    private static final Logger log = LoggerFactory.getLogger(ReconciliationJob.class);

    private final LedgerRepository ledgerEntries;
    private final WalletBalanceRepository walletBalances;
    private final ReconciliationService reconciliationService;
    private final ReconciliationRunRepository runs;

    @Scheduled(cron = "0 0 1 * * *")                              // line 15
    @Transactional                                                 // line 16
    public void runDailyReconciliation() {                         // line 17
        LocalDate date = LocalDateTime.now().toLocalDate();        // line 18
        log.info("Start reconciliation for {}", date);             // line 19
        long start = System.currentTimeMillis();
        try {
            List<LedgerEntry> entries = ledgerEntries.findAll();   // line 23
            Map<Long, LedgerEntry> byWallet = new HashMap<>();     // line 24
            for (LedgerEntry e : entries) {                        // line 25
                byWallet.put(e.getWalletId(), e);
            }
            List<WalletBalance> balances = walletBalances.findByDate(date);  // line 29
            int matched = 0;
            int mismatched = 0;
            for (WalletBalance balance : balances) {               // line 32
                LedgerEntry entry = byWallet.get(balance.getWalletId());
                if (entry == null) {
                    reconciliationService.createAdjustment(balance, null);   // line 35
                    mismatched++;
                } else if (entry.getAmount().equals(balance.getAmount())) {  // line 37
                    matched++;
                } else {
                    reconciliationService.createAdjustment(balance, entry);  // line 40
                    mismatched++;
                }
            }
            runs.save(new ReconciliationRun(date, "DONE", matched, mismatched));  // line 44
            log.info("Done {} matched={} mismatched={} elapsedMs={}",   // line 45
                    date, matched, mismatched, System.currentTimeMillis() - start);
        } catch (Exception ex) {                                   // line 47
            log.info("Reconciliation failed: {}", ex.getMessage());  // line 48
        }
    }
}` },
    { name: 'ReconciliationService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ReconciliationService {

    private final AdjustmentRepository adjustments;

    public void createAdjustment(WalletBalance balance, LedgerEntry entry) {  // line 8
        BigDecimal expected = entry == null ? BigDecimal.ZERO : entry.getAmount();  // line 9
        BigDecimal actual = balance.getAmount();                       // line 10
        Adjustment adjustment = new Adjustment();                      // line 11
        adjustment.setWalletId(balance.getWalletId());
        adjustment.setRunDate(balance.getDate());
        adjustment.setExpectedAmount(expected);
        adjustment.setActualAmount(actual);
        adjustment.setDifference(actual.subtract(expected));           // line 16
        adjustment.setStatus("OPEN");
        adjustments.save(adjustment);                                  // line 19
        // khong co unique constraint (run_date, wallet_id) de chong trung
    }
}

@Entity
@Table(name = "adjustments")
class Adjustment {                                                     // line 24
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long walletId;
    private LocalDate runDate;
    private BigDecimal expectedAmount;
    private BigDecimal actualAmount;
    private BigDecimal difference;
    private String status;
    // getters/setters omited
}` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  datasource:
    url: jdbc:postgresql://postgres:5432/wallet
    username: wallet_user
    password: \${DB_PASSWORD}          # line 6
    hikari:
      maximum-pool-size: 20            # line 8
  task:
    scheduling:
      pool:
        size: 2                        # line 12

logging:
  level:
    com.example.finance: INFO          # line 16

# Ghi chu PR:
# - chua co cau hinh spring.jackson.time-zone / user.timezone
# - chua co bean Clock voi ZoneId Asia/Ho_Chi_Minh   # line 21
# - chua co ShedLock (bang shedlock, @EnableSchedulerLock)
# - container Docker mac dinh chay UTC

server:
  port: 8080
  shutdown: graceful
  tomcat:
    threads:
      max: 200
      min-spare: 20
    connection-timeout: 20000

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  endpoint:
    health:
      show-details: when-authorized` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại job đối soát cho đúng (chỉ một pod chạy, chia batch có transaction riêng, không nạp hết dữ liệu vào bộ nhớ, so sánh tiền đúng cách, mốc thời gian theo Asia/Ho_Chi_Minh, lỗi phải lộ ra thay vì bị nuốt) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: tiền bị điều chỉnh trùng/sai → sập hệ thống vì bộ nhớ và transaction giữ kết nối quá lâu → đối soát sai ngày → lỗi bị nuốt không ai biết. Hệ thống có mấy pod, cron @Scheduled ở mỗi pod có tự tránh nhau không? @Transactional bao cả job 40 phút sẽ giữ luồng kết nối Hikari nào?',
    'findAll() 2 triệu dòng entity tốn khoảng bao nhiêu bộ nhớ so với heap của pod? BigDecimal "100.0" và "100.00" có bằng nhau theo equals không (khác scale)? Container mặc định UTC trong khi nghiệp vụ là ngày Việt Nam (UTC+7) thì mốc ngày lệch thế nào?',
    'Khi một dòng lỗi giữa chừng, catch ở dòng 47–48 làm gì với stack trace, với bản ghi ReconciliationRun và với lần chạy lại ngày mai? Chạy lại cùng một ngày thì bảng adjustments có chống trùng không?',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: job chạy trùng trên cả 3 pod (tạo bút toán điều chỉnh trùng, sai tiền), @Transactional bao trọn 40 phút giữ kết nối và khoá quá lâu, và findAll() nạp 2 triệu dòng vào heap dễ OutOfMemoryError. Thêm 3 major: so sánh BigDecimal bằng equals nên lệch scale bị báo nhầm là lệch tiền, mốc thời gian theo múi giờ mặc định của máy chủ (UTC) thay vì Asia/Ho_Chi_Minh nên đối soát sai ngày, và nuốt exception chỉ log.info khiến kế toán tưởng đã đối soát xong. Không approve; đề xuất bản sửa theo hướng một pod chạy, chia batch và lộ lỗi đúng cách.

### Giải thích thuật ngữ cho người mới

- **Pod** là một bản sao đang chạy của ứng dụng. Hệ thống có 3 pod sau load balancer giống như 3 nhân viên giống hệt nhau cùng chia việc; request của người dùng có thể rơi vào bất kỳ ai. Vì vậy việc gì cần làm đúng một lần (như job đêm) phải có cơ chế chỉ một pod được làm.
- **@Scheduled** là annotation của Spring đặt lịch tự chạy: cron "0 0 1 * * *" đọc theo thứ tự giây phút giờ ngày tháng thứ trong tuần, nghĩa là 1:00:00 mỗi ngày. Điểm mấu chốt: mỗi pod đều có bộ đếm giờ riêng và đều tự chạy đúng giờ đó, Spring không tự phối hợp giữa các pod.
- **ShedLock** là thư viện khoá phân tán cho job định kỳ: pod nào giành được khoá trong bảng shedlock của PostgreSQL (hoặc Redis) thì chạy, các pod còn lại bỏ qua lượt này. Ví như phòng họp chỉ có một chìa khoá treo ở bảng tin chung — ai lấy được chìa thì vào họp, người đến sau thấy hết chìa thì thôi.
- **Transaction** (giao dịch) là nguyên tắc tất cả hoặc không có gì, như chuyển tiền gồm trừ người gửi và cộng người nhận phải thành công cùng nhau. Trong lúc transaction chưa kết thúc, hệ thống giữ một kết nối tới PostgreSQL (lấy từ HikariCP pool, tối đa 20 kết nối mỗi pod) và giữ các khoá dòng đã sửa. Transaction kéo dài 40 phút nghĩa là một kết nối bị giữ 40 phút và mọi thay đổi dở dang không ai thấy cho đến phút cuối.
- **Heap** là phần bộ nhớ RAM mà tiến trình Java dùng để chứa đối tượng đang sống (entity, danh sách, bản đồ). Mỗi entity nạp từ JPA tốn vài trăm byte đến vài KB kèm chi phí danh sách và chỉ số; 2 triệu dòng nhân lên dễ vượt heap 1–2 GB của pod.
- **Batch** là chia việc lớn thành từng mẻ nhỏ, ví dụ xử lý 5.000 dòng rồi commit một lần, nghỉ một chút, làm mẻ tiếp theo. Chia batch thì lỗi ở mẻ sau không làm mất mẻ trước, và bộ nhớ chỉ cần chứa một mẻ.
- **BigDecimal** lưu số thập phân chính xác cho tiền. Hai giá trị 100.0 và 100.00 cùng số tiền nhưng khác số chữ số sau dấu chấm (gọi là khác scale). equals() của BigDecimal so cả scale nên coi là khác, còn compareTo() chỉ so giá trị số học nên coi là bằng.
- **Múi giờ**: container thường mặc định UTC (giờ quốc tế), Việt Nam là UTC+7. Giao dịch lúc 00:30 ngày 2 theo giờ Việt Nam vẫn là 17:30 ngày 1 theo UTC, nên lấy ngày theo giờ máy chủ sẽ đối soát chệch một ngày ở biên nửa đêm.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ReconciliationJob 15 | @Scheduled chạy trên **cả 3 pod** cùng lúc, không có ShedLock hay khoá phân tán nào | Ba pod cùng đối soát, cùng tạo bút toán điều chỉnh cho cùng một dòng lệch: adjustment nhân ba, số dư bị sửa sai trực tiếp — sai tiền |
| Blocker | ReconciliationJob 16 | @Transactional bao cả job 40 phút: giữ một kết nối Hikari và vùng undo/log suốt thời gian chạy | Pod treo một kết nối 40 phút (pool chỉ có 20), transaction dài dễ chạm timeout của proxy/DB và sập toàn bộ 40 phút công việc; nếu lỗi ở phút 39 phải rollback hết |
| Blocker | ReconciliationJob 23–24 | findAll() nạp **2 triệu dòng** entity cộng thêm HashMap vào heap | Ước tính mỗi entity kèm danh sách tốn khoảng 800 byte trở lên thì 2 triệu dòng đã vượt 1,6 GB, cộng HashMap vượt heap pod: OutOfMemoryError, pod bị restart, job không bao giờ chạy xong |
| Major | ReconciliationJob 37 | So sánh tiền bằng BigDecimal.equals: so cả scale | Số tiền 100.0 ở sổ cái và 100.00 ở số dư ví bị coi là lệch, sinh adjustment giả hàng loạt mỗi đêm; kế toán ngập trong lệch giả và bỏ sót lệch thật |
| Major | ReconciliationJob 15, 18 | Cron không chỉ định zone và LocalDateTime.now() lấy theo múi giờ máy chủ (mặc định UTC) thay vì Asia/Ho_Chi_Minh | Job ghi chạy 1:00 UTC tức 8:00 giờ Việt Nam (sát hạn nộp báo cáo), và ngày đối soát lệch ở biên nửa đêm: giao dịch đầu ngày bị tính sang ngày hôm trước |
| Major | ReconciliationJob 47–48 | catch Exception chỉ log.info với getMessage(): nuốt lỗi, mất stack trace, không ghi trạng thái FAILED | Đêm đó đối soát hỏng nhưng không ai hay: không có dòng DONE giả cũng không có cảnh báo, kế toán tưởng đã khoá sổ, sai lệch tiền chỉ lộ ra khi kiểm toán tuần sau |
| Minor | ReconciliationService 19 | Bảng adjustments không có unique constraint theo (run_date, wallet_id) | Chạy lại job (kể cả cố ý) tạo bút toán trùng cho cùng một ngày và ví mà không bị chặn ở tầng DB |
| Minor | ReconciliationJob 23–45 | Không có điểm kiểm tra tiến độ (checkpoint): chết giữa chừng phải làm lại từ đầu | Job 40 phút lỗi ở 80% chặng vẫn phải chạy lại toàn bộ, càng sát giờ chốt sổ 8:00 càng dễ trượt tiến độ |

### Bản sửa đề xuất

~~~java
@Component
@RequiredArgsConstructor
public class ReconciliationJob {

    private final BatchService batches;          // bean khac: transaction theo batch
    private final ReconciliationRunRepository runs;
    private final Clock clock;                   // Clock.system(ZoneId.of("Asia/Ho_Chi_Minh"))

    @Scheduled(cron = "0 0 1 * * *", zone = "Asia/Ho_Chi_Minh")
    @SchedulerLock(name = "dailyReconciliation", lockAtMostFor = "PT1H", lockAtLeastFor = "PT5M")
    public void runDailyReconciliation() {
        LocalDate date = LocalDate.now(clock);
        long lastId = 0;
        int matched = 0, mismatched = 0;
        try {
            while (true) {
                var batch = batches.processBatch(date, lastId, 5000);
                if (batch.processed() == 0) break;
                matched += batch.matched(); mismatched += batch.mismatched();
                lastId = batch.lastId();
            }
            runs.save(ReconciliationRun.done(date, matched, mismatched));
        } catch (RuntimeException ex) {
            log.error("Reconciliation failed for {}", date, ex);   // co stack trace
            runs.save(ReconciliationRun.failed(date, ex.getMessage()));
            throw ex;                                              // de he thong canh bao
        }
    }
}
~~~

- **Chỉ một pod chạy**: thêm ShedLock (dependency shedlock-spring và shedlock-provider-jdbc-template cho Spring Boot 3.x), bật @EnableSchedulerLock và tạo bảng shedlock(name, locked_at, lock_until, locked_by) trong PostgreSQL. Pod giành được khoá mới chạy; lockAtMostFor PT1H phải lớn hơn thời gian chạy tối đa 40 phút cộng biên an toàn.
- **Transaction theo từng batch**: BatchService.processBatch() ở bean khác, mang @Transactional riêng cho 5.000 dòng, để mỗi batch giữ kết nối vài giây rồi nhả. Lỗi ở batch sau không cuốn theo các batch trước, và không còn transaction 40 phút giữ kết nối Hikari.
- **Không nạp hết vào heap**: duyệt theo con trỏ khoá tăng dần (WHERE id > lastId ORDER BY id LIMIT 5000), tức keyset pagination; bộ nhớ chỉ chứa một batch tại một thời điểm. Tránh dùng JPA Stream kéo dài qua nhiều transaction vì stream đó xung đột với cách chia batch ở trên.
- **So sánh tiền đúng cách**: dùng compareTo() != 0 thay vì equals(), để 100.0 và 100.00 được coi là bằng nhau; mọi so sánh BigDecimal về tiền đều nên dùng compareTo.
- **Mốc thời gian rõ ràng**: cron đặt zone Asia/Ho_Chi_Minh, ngày nghiệp vụ lấy từ Clock cố định ZoneId đó qua LocalDate.now(clock) — vừa đúng múi giờ Việt Nam vừa kiểm thử được bằng Clock cố định trong test.
- **Lộ lỗi thay vì nuốt lỗi**: bắt lỗi thì log.error kèm stack trace, ghi bản ghi FAILED và ném lại để hệ thống giám sát nhìn thấy; tuyệt đối không ghi DONE khi job chưa chạy xong.
- **Chống trùng khi chạy lại**: thêm unique constraint (run_date, wallet_id) cho bảng adjustments ở tầng DB làm chốt cuối, kể cả khi có người chạy tay lại job.

### Test cần thêm trước khi approve

- **Test chạy trùng**: dựng hai instance job dùng chung một PostgreSQL (Testcontainers), kích hoạt cùng lúc, assert chỉ một instance chạy và số adjustment chỉ bằng một lần đối soát.
- **Test múi giờ biên**: cố định Clock ở 2026-12-02T00:30 theo Asia/Ho_Chi_Minh, assert ngày đối soát là 2026-12-02 (không phải 2026-12-01 theo UTC).
- **Test scale của BigDecimal**: một dòng số dư 100.00 và sổ cái 100.0 phải được tính là matched, không tạo adjustment.
- **Test lỗi giữa chừng**: ép batch thứ ba ném lỗi, assert hai batch đầu vẫn được commit, bản ghi run ở trạng thái FAILED, và chạy lại job không tạo adjustment trùng.
- **Test dữ liệu lớn**: nạp 200.000 dòng mẫu trong test hiệu năng riêng, assert heap không tăng tuyến tính theo tổng số dòng (chỉ chứa một batch) và job hoàn thành không OutOfMemoryError.
- **Test transaction ngắn**: trong lúc job chạy, assert kết nối Hikari được nhả sau mỗi batch để các request web vẫn lấy được kết nối.

### Cách viết comment review
- Blocker: "Job chạy trên cả 3 pod cùng 1:00 nên sẽ tạo adjustment nhân ba. Cần ShedLock để chỉ một pod giành khoá (đã có mẫu code ở bản sửa)."
- Blocker: "@Transactional bao cả job 40 phút giữ kết nối Hikari suốt thời gian đó và một lỗi ở cuối cuốn bay toàn bộ. Chia batch 5.000 dòng, mỗi batch một transaction ở bean riêng."
- Blocker: "findAll() 2 triệu dòng cộng HashMap sẽ vượt heap của pod và OutOfMemoryError ngay đêm đầu. Duyệt theo con trỏ id tăng dần như bản sửa."
- Major: "equals() của BigDecimal so cả scale: 100.0 và 100.00 sẽ báo lệch giả. Dùng compareTo() != 0 cho mọi so sánh tiền."
- Major: "LocalDateTime.now() lấy giờ UTC của container trong khi nghiệp vụ là ngày Việt Nam. Đặt zone cho cron và tiêm Clock cố định Asia/Ho_Chi_Minh."
- Major: "catch chỉ log.info getMessage() làm lỗi biến mất không dấu vết và kế toán tưởng đã đối soát xong. Log error kèm stack trace, ghi FAILED và ném lại."
- Khen phần làm tốt (ghi bản ghi run kèm số liệu, tách ReconciliationService) và đề nghị pair về ShedLock trước khi sửa tiếp.

> Senior tip: Mọi job định kỳ chạy trên hệ thống nhiều pod mình đều soi bốn câu: chỉ một pod có chạy không (ShedLock), transaction có bị kéo dài quá vài phút không, dữ liệu có nạp hết vào heap không, và lỗi có lộ ra bằng trạng thái FAILED cùng cảnh báo không. Thêm hai thói quen nhỏ: mọi mốc thời gian nghiệp vụ đều đi qua Clock có ZoneId tường minh, và mọi phép so sánh tiền đều dùng compareTo. Một lần job đối soát âm thầm lỗi suốt ba đêm chỉ vì log.info nuốt exception — từ đó trong team mình, catch mà không đổi trạng thái thành FAILED coi như chưa viết xong.`,
  rubric: [
    'Chỉ ra @Scheduled chạy trên cả 3 pod không có ShedLock nên tạo bút toán điều chỉnh trùng, sai tiền',
    'Chỉ ra @Transactional bao cả job 40 phút giữ kết nối Hikari quá lâu và rủi ro rollback toàn bộ',
    'Chỉ ra findAll() 2 triệu dòng vào heap gây OutOfMemoryError, đề xuất duyệt theo batch/keyset pagination',
    'Chỉ ra so sánh BigDecimal bằng equals sai vì khác scale (100.0 khác 100.00), đề xuất compareTo',
    'Chỉ ra LocalDateTime.now()/cron không theo Asia/Ho_Chi_Minh nên lệch ngày đối soát ở biên nửa đêm',
    'Chỉ ra catch chỉ log.info nuốt exception, mất stack trace, không ghi FAILED khiến lỗi im lặng',
    'Đề xuất test: chạy trùng hai instance, Clock cố định biên múi giờ, lệch scale, lỗi giữa chừng khi chạy lại không trùng',
  ],
  tags: ['code-review', 'scheduled', 'shedlock', 'distributed-lock', 'transaction', 'batch', 'pagination', 'bigdecimal', 'timezone', 'clock', 'exception-handling', 'unique-constraint', 'pull-request'],
},
{
  id: 'lab-review-010',
  category: 'review',
  title: 'PR "Thêm cache Redis cho phí vận chuyển theo hạng khách hàng"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Checkout** của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7 dùng chung, 3 pod sau load balancer). Trang thanh toán đang chậm ở bước tính phí vận chuyển (p95 khoảng 180 ms vì mỗi lần tính phải tra bảng quy tắc phí theo tỉnh và cân nặng), một dev mid mở PR thêm **cache Redis** bằng Spring Cache cho hàm tính phí. Phí vận chuyển không hề giống nhau giữa các khách: cùng một kiện hàng ở Hà Nội nặng 2 kg, khách hạng BRONZE phải trả 30.000 đồng, khách SILVER được giảm 20% còn 24.000 đồng, khách GOLD dùng mã FREESHIP được miễn phí còn 0 đồng — và trong đợt sale 9.9, cả bảng quy tắc phí bị đội vận hành sửa liên tục. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; cao điểm dự kiến khoảng 6.000 lượt thanh toán mỗi phút.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phỏng vấn phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (khách thấy sai số tiền của người khác, lỗi chỉ nổ ở lần gọi thứ hai, giá cũ sống lại sau khi đã sửa giá) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7312.md', lang: 'text', content: `PR #7312  perf(checkout): cache phí vận chuyển bằng Redis
Author: khanh.vo   Reviewers: bạn, lead.tuan   Base: release/2026.12

## What
- ShippingFeeService.quote(province, tier, voucherCode, weightKg): tính phí vận chuyển có cache Redis
- Khoá cache: "fee:" + province + ":" + weightKg (theo PR: phí gốc chỉ phụ thuộc tỉnh và cân nặng)
- CacheConfig: RedisCacheManager dùng Jackson serializer, TTL 30 phút
- ShippingFeeService.updateFeeRule(): đội vận hành sửa phí gốc trong bảng shipping_fee_rules

## Why
- quote() p95 = 180 ms, phần lớn thời gian tra bảng quy tắc phí trong PostgreSQL.
- Cao điểm 9.9 dự kiến ~6.000 lượt thanh toán/phút; bảng quy tắc có 63 tỉnh × 4 khoảng cân nặng.
- Trong đợt sale, đội vận hành sửa phí gốc nhiều lần mỗi giờ (script cập nhật hàng loạt).

## Notes
- CI xanh: unit test dùng mock repository và SimpleCacheManager trong RAM (cache.type=simple ở profile test).
- Test tay bằng Postman trên máy local (profile test): gọi quote() hai lần, lần hai nhanh hơn và kết quả đúng.
- Chưa test với Redis thật; chưa đo hit rate; chưa thử hai khách khác hạng gọi liên tiếp cùng một kiện hàng.` },
    { name: 'ShippingFeeService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ShippingFeeService {

    private final ShippingFeeRuleRepository rules;      // bảng shipping_fee_rules
    private final VoucherRepository vouchers;
    private final CacheManager cacheManager;

    @Cacheable(value = "shipping-fee", key = "'fee:' + #province + ':' + #weightKg")   // line 10
    public ShippingQuote quote(String province, MembershipTier tier, String voucherCode, int weightKg) {   // line 11
        if (weightKg <= 0) {                                                       // line 12
            throw new IllegalArgumentException("weightKg phai duong");
        }
        var rule = rules.findActiveByProvinceAndWeightBand(province, weightKg)     // line 15
                .orElseGet(() -> ShippingFeeRule.defaultRule(province));           // line 16
        BigDecimal fee = rule.getBaseFee();                                        // line 17
        if (tier == MembershipTier.SILVER) {                                       // line 18
            fee = fee.multiply(new BigDecimal("0.80"));                            // line 19: giảm 20%
        } else if (tier == MembershipTier.GOLD) {                                  // line 20
            fee = fee.multiply(new BigDecimal("0.50"));                            // line 21: giảm 50%
        }
        boolean freeShip = voucherCode != null                                     // line 23
                && vouchers.existsValidCode(voucherCode.trim().toUpperCase());     // line 24
        if (freeShip) {                                                            // line 25
            fee = BigDecimal.ZERO;                                                 // line 26: miễn phí vận chuyển
        }
        return new ShippingQuote(province, tier, voucherCode, fee, rule.getVersion());   // line 28
    }

    @Transactional                                                                  // line 31
    public void updateFeeRule(String province, int weightKg, BigDecimal newBaseFee) {   // line 32
        var rule = rules.findActiveByProvinceAndWeightBand(province, weightKg)    // line 33
                .orElseThrow();
        var cache = cacheManager.getCache("shipping-fee");                        // line 35
        cache.clear();                                                            // line 36: xoá TOÀN BỘ cache "cho chắc"
        rule.setBaseFee(newBaseFee);                                              // line 37
        rules.save(rule);                                                         // line 38
        // transaction chỉ commit sau khi method này trả về; giữa dòng 36 và lúc commit,  // line 39
        // luồng thanh toán khác có thể đọc lại giá cũ từ PostgreSQL rồi ghi vào cache    // line 40
    }
}

// Kết quả tính phí: phí cuối cùng đã gồm giảm theo hạng và mã freeship       // line 44
public record ShippingQuote(String province, MembershipTier tier, String voucherCode, BigDecimal fee, long ruleVersion) {}   // line 45

enum MembershipTier { BRONZE, SILVER, GOLD }                                  // line 47` },
    { name: 'CacheConfig.java', lang: 'java', content: `@Configuration
public class CacheConfig {

    @Bean                                                                      // line 5
    public RedisCacheManager cacheManager(RedisConnectionFactory factory) {    // line 6
        var configuration = RedisCacheConfiguration.defaultCacheConfig()       // line 7
                .disableCachingNullValues()                                    // line 8
                .entryTtl(Duration.ofMinutes(30))                              // line 9
                .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(   // line 10
                        new Jackson2JsonRedisSerializer<>(Object.class)));     // line 11: ép kiểu dữ liệu cache là Object
        return RedisCacheManager.builder(factory)                              // line 13
                .cacheDefaults(configuration)
                .build();
    }
}

// Ghi chú PR: chưa có bean ObjectMapper riêng cho cache, chưa đăng ký kiểu    // line 18
// ShippingQuote với serializer, và chưa có CacheErrorHandler để Redis lỗi    // line 19
// thì bỏ qua cache, đọc trực tiếp từ PostgreSQL.                             // line 20` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  cache:
    type: redis                           # line 4
    redis:
      time-to-live: 30m                   # line 6
  data:
    redis:
      host: redis.internal                # line 10
      port: 6379
      timeout: 2000ms                     # line 13
      lettuce:
        pool:
          max-active: 8                   # line 17
          max-idle: 8
          min-idle: 0
  datasource:
    url: jdbc:postgresql://postgres:5432/checkout
    username: checkout_user
    password: \${DB_PASSWORD}             # line 24

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,caches    # line 31
  endpoint:
    health:
      show-details: when-authorized

# Ghi chú PR: chưa cấu hình CacheErrorHandler; Redis dùng chung cho cả tính năng khác,
# giới hạn bộ nhớ 2 GB với chính sách allkeys-lru (đầy thì tự đuổi entry cũ nhất ít dùng).` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần cache phí vận chuyển cho đúng (khoá cache chứa mọi yếu tố làm thay đổi số tiền, serializer đọc lại đúng kiểu dữ liệu, xoá cache sau khi giao dịch đã lưu xong, xử lý mã voucher do người dùng tự gõ) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro tiền: khách nào dùng chung khoá "fee:Hà Nội:2" với khách nào? Nếu khách BRONZE không mã gọi trước, khách GOLD có mã FREESHIP gọi sau nhận kết quả gì — và chiều ngược lại thì ai mất tiền?',
    'Lần gọi đầu tiên (cache miss) và lần gọi thứ hai (cache hit) đi qua những con đường khác nhau thế nào? Object.class ở CacheConfig dòng 11 khiến Jackson đọc JSON thành kiểu dữ liệu gì, và Spring ép kiểu sang ShippingQuote có thành công không?',
    'Ở updateFeeRule(), cache bị xoá ở dòng nào so với lúc rules.save() và lúc transaction commit thật sự? Một luồng thanh toán chen vào giữa hai mốc đó sẽ nạp giá nào vào cache? Còn cache.clear() toàn bộ mỗi lần đội vận hành sửa một mức phí thì điều gì xảy ra với các khoá nóng?',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: khoá cache thiếu hạng khách và mã voucher nên khách này nhận số tiền của khách kia (GOLD dùng FREESHIP vẫn bị tính 30.000 đồng, hoặc khách thường nhận phí 0 đồng), serializer Jackson khai báo kiểu Object nên lần gọi cache hit thứ hai ném ClassCastException ngay tại trang thanh toán, và xoá cache trước khi transaction commit khiến luồng khác nạp lại giá cũ vào cache. Thêm 3 major: mỗi lần sửa phí lại xoá sạch cache vào giờ cao điểm, khoá dùng cân nặng thô và tên tỉnh thô không giới hạn nên phân mảnh và nở vô hạn, và Redis chậm hoặc chết thì trang thanh toán lỗi theo. Không approve; đề xuất bản sửa tách voucher ra khỏi cache, dùng serializer đúng kiểu và xoá cache sau commit.

### Giải thích thuật ngữ cho người mới

- **Phí vận chuyển cá nhân hoá** là số tiền khác nhau tuỳ từng khách, dù cùng một kiện hàng. Ví dụ cùng đơn hàng nặng 2 kg ở Hà Nội: khách BRONZE trả 30.000 đồng, khách SILVER giảm 20% còn 24.000 đồng, khách GOLD có mã FREESHIP trả 0 đồng. Hệ quả trực tiếp: mọi yếu tố làm thay đổi số tiền (tỉnh, cân nặng, hạng khách, mã voucher) đều là một phần của danh tính bản sao trong cache.
- **Khoá cache (cache key)** là nhãn dán trên ngăn tủ Redis để phân biệt các bản sao. Hai lượt tính phí chỉ được dùng chung một ngăn tủ khi chúng giống hệt nhau ở mọi yếu tố quyết định kết quả; thiếu một yếu tố là người sau lấy nhầm bản sao của người trước.
- **Serializer** là bộ chuyển đối tượng Java thành chữ (JSON) để cất vào Redis, và chiều ngược lại. Nếu khai báo kiểu đích là Object thì khi đọc lại, Jackson không biết cần dựng thành ShippingQuote nên trả về một bản đồ khoá–giá trị (LinkedHashMap); Spring sau đó ép bản đồ đó sang ShippingQuote và ném ClassCastException.
- **Cache hit và cache miss**: gọi lần đầu chưa có bản sao gọi là miss — tính từ PostgreSQL rồi cất vào Redis, mọi thứ trông bình thường. Gọi lần sau có bản sao gọi là hit — phải đọc và dựng lại đối tượng từ Redis, và đây chính là lúc lỗi serializer mới lộ ra. Vì vậy test gọi một lần hoặc dùng cache giả trong RAM không bao giờ bắt được lỗi này.
- **Transaction commit** là thời điểm dữ liệu sửa trong PostgreSQL chính thức có hiệu lực với mọi người. Trước lúc commit, người khác vẫn đọc thấy giá cũ. Xoá cache trước commit tạo một khoảng trống nguy hiểm: luồng khác chen vào đọc giá cũ và cất lại vào cache, rồi giao dịch mới commit xong nhưng cache lại chứa giá cũ.
- **Đuổi entry (eviction)** là khi Redis đầy bộ nhớ thì tự bỏ bớt bản sao cũ ít được dùng theo chính sách allkeys-lru. Entry nào càng ít được đọc (ví dụ khoá tạo từ cân nặng lẻ hiếm gặp) càng dễ bị đuổi, còn khoá nóng được đọc liên tục thì ở lại.
- **TTL (time to live)** là hạn sống của mỗi bản sao trong cache; ví dụ 30 phút nghĩa là hết 30 phút bản sao tự bị xoá và lần gọi sau tính lại từ PostgreSQL.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ShippingFeeService 10–28 | Khoá cache chỉ gồm tỉnh và cân nặng, nhưng kết quả còn phụ thuộc hạng khách (dòng 18–21) và mã voucher (dòng 23–26) đều nằm trong phần bị cache | Khách BRONZE gọi trước với phí 30.000 đồng thì khách GOLD có FREESHIP gọi sau cũng nhận 30.000 đồng và khiếu nại; chiều ngược lại, khách thường nhận phí 0 đồng của người dùng FREESHIP trước đó — công ty mất tiền vận chuyển hàng loạt |
| Blocker | CacheConfig 10–11 | Serializer khai báo kiểu đích là Object.class: lần miss ghi JSON bình thường, lần hit Jackson dựng lại LinkedHashMap thay vì ShippingQuote | Lần gọi thứ hai trên cùng một khoá ném ClassCastException, trang thanh toán trả 500 đúng vào cao điểm 9.9; lỗi không lộ trong unit test vì test dùng SimpleCacheManager trong RAM bỏ qua Redis serializer |
| Blocker | ShippingFeeService 36–38 | Xoá cache (dòng 36) trước khi lưu và commit transaction (dòng 38, commit sau khi method trả về): luồng thanh toán chen giữa sẽ đọc giá cũ từ PostgreSQL và ghi lại vào cache | Giá cũ sống lại trong cache suốt TTL 30 phút dù đội vận hành đã sửa giá xong; khách tiếp tục trả phí cũ (hoặc phí 0 đồng cũ) cả buổi sale mà không ai biết vì DB đã đúng |
| Major | ShippingFeeService 36 | Mỗi lần sửa một mức phí lại gọi cache.clear() xoá toàn bộ cache shipping-fee thay vì chỉ các khoá bị ảnh hưởng | Script cập nhật hàng loạt lúc sale xoá sạch mọi khoá nóng mỗi lần chạy; các lượt thanh toán sau đó đồng loạt miss và đánh vào PostgreSQL đúng giờ cao điểm — cache càng chăm chỉ xoá thì càng vô dụng |
| Major | ShippingFeeService 10, 12 | Khoá dùng cân nặng nguyên thô (mọi số nguyên 1, 2, 3... không có giới hạn trên) và tên tỉnh dạng chữ thô, trong khi quy tắc phí chỉ có 4 khoảng cân nặng | Hai kiện 2 kg và 3 kg cùng một khoảng phí vẫn tạo hai khoá riêng (phân mảnh, hit rate thấp), còn bot hoặc khách tò mò gửi weightKg = 1 đến 100000 sẽ tạo hàng triệu khoá rác, đầy Redis 2 GB và đuổi cả các khoá nóng theo allkeys-lru |
| Major | application.yml 13, 17 | Không có CacheErrorHandler: Redis chậm (timeout 2 giây) hoặc tạm chết sẽ ném lỗi thẳng vào luồng thanh toán | Trang thanh toán chờ tối đa 2 giây rồi trả 500 dù PostgreSQL vẫn khoẻ; pool Lettuce tối đa 8 kết nối dùng chung càng nghẽn nhanh hơn ở mức 6.000 lượt mỗi phút — cache hỏng lẽ ra phải tự bỏ qua và đọc DB |
| Minor | ShippingFeeService 10–11 | province không được kiểm tra null/trắng và không chuẩn hoá trước khi tạo khoá | province null tạo khoá "fee:null:2" dùng chung cho mọi khách bị lỗi gửi thiếu tỉnh (họ nhận phí mặc định của nhau), còn "Hà Nội " và "Hà Nội" là hai khoá khác nhau cho cùng một tỉnh |
| Minor | application.yml 31 | management exposure mở cả endpoint caches | Ai chạm tới cổng quản trị cũng gọi được DELETE lên /actuator/caches và xoá sạch cache giữa giờ cao điểm (một dạng phá hoại không cần đăng nhập) |

### Bản sửa đề xuất

~~~java
@Bean
RedisCacheManager cacheManager(RedisConnectionFactory f) {
    var cfg = RedisCacheConfiguration.defaultCacheConfig()
            .entryTtl(Duration.ofMinutes(10))
            .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(new Jackson2JsonRedisSerializer<>(ShippingQuote.class)));
    return RedisCacheManager.builder(f).cacheDefaults(cfg).build();
}
@Service @RequiredArgsConstructor
public class ShippingFeeService {
    private final ShippingFeeRuleRepository rules; private final VoucherRepository vouchers; private final CacheManager cacheManager;
    @Cacheable(value = "shipping-fee-v2", key = "'fee:' + #provinceCode + ':' + #tier + ':' + #band")
    public ShippingQuote quoteBase(String provinceCode, MembershipTier tier, int band) {
        var rule = rules.findActive(provinceCode, band).orElseThrow();
        BigDecimal fee = rule.getBaseFee().multiply(tier.discountRate());
        return new ShippingQuote(provinceCode, tier, null, fee, rule.getVersion());
    }
    public ShippingQuote quote(String provinceCode, MembershipTier tier, String voucher, int weightKg) {
        var base = quoteBase(provinceCode, tier, bandOf(weightKg));
        if (voucher == null || voucher.isBlank()) return base;
        return vouchers.isFreeShip(voucher.trim().toUpperCase()) ? base.withFee(BigDecimal.ZERO) : base;
    }
    @Transactional
    public void updateFeeRule(String provinceCode, int band, BigDecimal newFee) {
        rules.findActive(provinceCode, band).orElseThrow().setBaseFee(newFee);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            public void afterCommit() { var c = cacheManager.getCache("shipping-fee-v2");
                for (var t : MembershipTier.values()) c.evict("fee:" + provinceCode + ":" + t + ":" + band); } });
    }
}
~~~

- **Tách voucher ra khỏi cache**: phí gốc theo hạng được cache đúng một lần cho mỗi bộ (mã tỉnh, hạng, khoảng cân nặng); mã FREESHIP được kiểm tra và áp dụng ngoài cache mỗi lượt. Cách này vừa chặn rò rỉ số tiền giữa các khách, vừa tránh nhét chuỗi mã do người dùng tự gõ (kể cả mã sai, mã bot dò) vào khoá cache — nguồn tạo khoá vô hạn. Mã tỉnh và khoảng cân nặng (band) được chuẩn hoá ở biên API: tỉnh là một trong 63 mã cố định, cân nặng 1–50 kg đổi thành 4 khoảng, nên số khoá tối đa bị chặn ở 63 × 3 × 4 = 756 khoá. Trong bản sửa, discountRate(), withFee() và bandOf() là các hàm phụ trợ tự viết trong dự án (tỷ lệ giảm theo hạng, tạo bản sao ShippingQuote với phí mới, đổi cân nặng thành số thứ tự khoảng).
- **Serializer đúng kiểu**: Jackson2JsonRedisSerializer nhận ShippingQuote.class trực tiếp nên lần hit dựng lại đúng đối tượng; đổi tên cache thành shipping-fee-v2 để các entry cũ ghi theo format Object không bị đọc nhầm trong lúc chuyển đổi. Nếu sau này một cache chứa nhiều kiểu dữ liệu, thay bằng GenericJackson2JsonRedisSerializer có bật thông tin kiểu đầy đủ.
- **Xoá cache sau commit, xoá đúng khoá**: updateFeeRule() đăng ký xoá cache trong TransactionSynchronization.afterCommit() — chỉ khi PostgreSQL đã commit thật thì mới xoá đúng 3 khoá của tỉnh và khoảng cân nặng vừa sửa (3 hạng khách). Luồng thanh toán chen vào trước commit đọc giá cũ là đúng bản chất (giao dịch chưa có hiệu lực), và sau commit không còn cửa sổ nào ghi giá cũ ngược lại. Bỏ hẳn cache.clear() toàn cục cho từng lần sửa lẻ.
- **TTL 10 phút** làm chốt an toàn cuối nếu còn đường ghi nào quên xoá; đội vận hành sửa phí bao nhiêu lần trong sale cũng không còn rủi ro sai phí kéo dài cả buổi.
- **Fallback khi Redis lỗi**: đăng ký CacheErrorHandler chỉ log cảnh báo rồi cho phép đọc tiếp từ PostgreSQL, để cache (lớp đệm vô hình) hỏng không bao giờ làm sập trang thanh toán.

### Test cần thêm trước khi approve

- **Test cache hit với Redis thật (Testcontainers)**: gọi quote() hai lần trên cùng một khoá với Redis thật, assert lần hai vẫn trả đúng ShippingQuote và không ClassCastException. Test này bắt lỗi Object.class mà SimpleCacheManager trong unit test không bao giờ thấy.
- **Test cách ly người dùng**: gọi lần lượt BRONZE không mã, SILVER, GOLD có FREESHIP, rồi lại BRONZE trên cùng tỉnh và cân nặng; assert bốn số tiền lần lượt là 30.000, 24.000, 0 và 30.000 đồng.
- **Test đua xoá cache với sửa phí**: mô phỏng hai luồng — một luồng updateFeeRule() đang mở transaction chưa commit, một luồng quote() chạy chen vào; sau khi transaction commit, assert quote() trả phí mới chứ không phải phí cũ bị ghi ngược vào cache.
- **Test sửa phí hàng loạt**: sửa một mức phí lúc cache đang nóng; assert hit rate của các tỉnh và khoảng cân nặng khác không sụp về 0 (không còn clear toàn cục), và chỉ đúng các khoá bị ảnh hưởng thay đổi.
- **Test khoá bị chặn số lượng**: gửi các weightKg 1, 2, 3 cùng khoảng và chuỗi tỉnh có khoảng trắng thừa; assert dùng chung một khoá, và gửi mã voucher sai ngẫu nhiên hàng nghìn lần không tạo thêm khoá nào trong Redis.
- **Test Redis chết**: dừng Redis tạm thời trong test tích hợp; assert quote() vẫn tính đúng từ PostgreSQL (chậm hơn nhưng không 500) và checkout không chờ quá timeout.

### Cách viết comment review

- Blocker: "Khoá hiện tại chỉ có tỉnh và cân nặng, nhưng kết quả còn phụ thuộc hạng và voucher nằm trong method bị cache (dòng 18–26): GOLD có FREESHIP gọi sau BRONZE sẽ bị tính 30.000 đồng. Đề xuất tách voucher ra ngoài cache như bản sửa attached, khoá gồm tỉnh + hạng + khoảng cân nặng."
- Blocker: "Jackson2JsonRedisSerializer với Object.class chỉ lỗi ở lần hit: lần đầu ghi JSON bình thường, lần hai đọc lại thành LinkedHashMap rồi ép sang ShippingQuote sẽ ném ClassCastException. Đổi sang ShippingQuote.class như bản sửa; test hiện tại dùng SimpleCacheManager nên không bắt được."
- Blocker: "cache.clear() ở dòng 36 chạy trước khi transaction commit: luồng thanh toán chen vào giữa sẽ đọc giá cũ và ghi lại vào cache, giá cũ sống tiếp 30 phút sau khi đã sửa. Chuyển xoá cache vào afterCommit và chỉ xoá đúng 3 khoá của tỉnh đó."
- Major: "clear() toàn bộ mỗi lần sửa một mức phí sẽ xoá sạch khoá nóng ngay giữa sale. Xoá đúng khoá bị ảnh hưởng như bản sửa."
- Khen phần làm tốt (validate cân nặng dương, tách updateFeeRule thành method riêng rõ ràng) và đề nghị pair 30 phút về hai chủ đề serializer và thứ tự commit/xoá cache trước khi sửa tiếp.

> Senior tip: Mình soi mọi PR cache có dính tiền theo bốn câu hỏi: khoá có chứa mọi yếu tố làm thay đổi số tiền không (đặc biệt dữ liệu cá nhân hoá như hạng khách, mã khuyến mãi), serializer có đọc lại đúng kiểu ở lần hit không, việc xoá cache có đứng sau commit và đúng phạm vi khoá không, và đầu vào do người dùng tự gõ có bịt được số lượng khoá không. Một dấu hiệu kinh điển của PR cache chưa test thật: chạy đúng ở lần gọi đầu tiên với một người dùng duy nhất. Bắt tác giả test với Redis thật bằng hai tài khoản khác nhau — phần lớn lỗi cache sai tiền đều lộ ra ngay ở lượt gọi thứ hai.`,
  rubric: [
    'Chỉ ra khoá cache thiếu hạng khách và mã voucher nên khách này nhận số tiền của khách kia (GOLD FREESHIP vẫn trả phí thường hoặc khách thường nhận phí 0 đồng), đề xuất khoá gồm các yếu tố cá nhân hoá và tách voucher ra ngoài cache',
    'Chỉ ra Jackson2JsonRedisSerializer với Object.class khiến lần cache hit đọc lại thành LinkedHashMap và ném ClassCastException khi ép sang ShippingQuote, đề xuất serializer đúng kiểu ShippingQuote.class',
    'Chỉ ra xoá cache trước khi transaction commit tạo cửa sổ cho luồng khác nạp lại giá cũ vào cache, đề xuất xoá cache trong afterCommit',
    'Chỉ ra cache.clear() toàn bộ mỗi lần sửa phí xoá sạch khoá nóng giữa giờ cao điểm, đề xuất chỉ xoá các khoá bị ảnh hưởng',
    'Chỉ ra khoá dùng cân nặng thô không giới hạn và tên tỉnh thô gây phân mảnh, nở khoá vô hạn và đuổi khoá nóng, đề xuất chuẩn hoá mã tỉnh và khoảng cân nặng để chặn số lượng khoá',
    'Chỉ ra thiếu phương án dự phòng khi Redis chậm hoặc chết khiến trang thanh toán lỗi theo, đề xuất CacheErrorHandler bỏ qua cache và đọc PostgreSQL',
    'Đề xuất test với Redis thật: hit lần hai bắt lỗi serializer, hai khách khác hạng và voucher cách ly số tiền, đua sửa phí với thanh toán, Redis chết vẫn tính được phí',
  ],
  tags: ['code-review', 'redis', 'spring-cache', 'cache-key', 'personalization', 'membership-tier', 'voucher', 'jackson', 'serialization', 'classcast-exception', 'transaction', 'after-commit', 'cache-eviction', 'ttl', 'pull-request'],
},
{
  id: 'lab-review-011',
  category: 'review',
  title: 'PR "Job nhắc nợ hoá đơn quá hạn bằng @Scheduled + @Async"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Billing** của một công ty phần mềm bán thuê bao (Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod sau load balancer). Mỗi hoá đơn thuê bao có hạn thanh toán; quá hạn mà khách chưa trả thì hệ thống phải gửi email nhắc thanh toán kèm số tiền còn nợ và hạn mới, mỗi hoá đơn chỉ nhắc một lần cho mỗi chu kỳ quá hạn. Yêu cầu nghiệp vụ: khách quá hạn phải nhận email nhắc trong vòng 10 phút. Một dev mid mở PR thêm job chạy mỗi 5 phút bằng @Scheduled kết hợp @Async và ShedLock, với ý định rõ ràng là "ba lớp chống trùng". CI xanh (unit test pass với mail giả lập gửi tức thì). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; hệ thống hiện có khoảng 280.000 hoá đơn đang mở, riêng đêm cuối tháng số hoá đơn quá hạn mới phát sinh lên tới khoảng 40.000, và nhà cung cấp email chỉ bảo đảm gửi ổn định khoảng 20 email mỗi giây.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phỏng vấn phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (khách nhận email trùng, khách quá hạn không nhận email nào, email đã gửi nhưng dữ liệu bị quay lại) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7325.md', lang: 'text', content: `PR #7325  feat(billing): job nhắc nợ hoá đơn quá hạn bằng @Scheduled + @Async
Author: phuc.tran   Reviewers: bạn, lead.lan   Base: release/2026.12

## What
- PaymentReminderJob.run(): chạy sau mỗi 5 phút, quét hoá đơn có dueAt trong cửa sổ vừa qua, gửi email nhắc nợ
- @Async("reminderExecutor") để job không chặn luồng lập lịch
- @SchedulerLock chống chạy trùng giữa 3 pod; thêm synchronized "cho chắc thêm một lớp"
- Biến lastProcessedEnd trong bộ nhớ để lượt sau quét tiếp từ mốc cũ, không quét lại từ đầu
- ReminderSender.sendAndMark(): gửi email rồi đánh dấu remindedAt trong cùng transaction

## Why
- SLA nghiệp vụ: khách quá hạn nhận email nhắc trong vòng 10 phút.
- Email chạy mỗi 5 phút; nhà cung cấp email gửi được khoảng 20 email/giây.
- Đêm cuối tháng có khoảng 40.000 hoá đơn quá hạn mới; ngày thường khoảng 300 hoá đơn quá hạn mới mỗi 5 phút.
- Ước tính một lượt quét gửi trọn vẹn mất 7–12 phút khi nhà cung cấp chậm.

## Notes
- CI xanh: unit test mock mail sender (gửi tức thì) và chạy đúng 1 pod.
- Test tay trên staging 1 pod: gửi đúng, không trùng.
- Chưa test 3 pod cùng lúc, chưa test nhà cung cấp email chậm 2 giây mỗi email, chưa test deploy/restart pod giữa lúc job đang chạy.` },
    { name: 'PaymentReminderJob.java', lang: 'java', content: `@Component
@RequiredArgsConstructor
public class PaymentReminderJob {

    private final InvoiceRepository invoices;
    private final ReminderSender reminderSender;
    private final Clock clock;                                                       // ZoneId Asia/Ho_Chi_Minh

    private Instant lastProcessedEnd = Instant.now().minus(Duration.ofMinutes(5));   // line 9: mốc quét cũ nằm trong RAM của từng pod

    @Scheduled(fixedDelay = 300_000)                                                 // line 12: sau khi lượt trước kết thúc 5 phút
    @Async("reminderExecutor")                                                       // line 13
    @SchedulerLock(name = "paymentReminder", lockAtMostFor = "PT2M", lockAtLeastFor = "PT1M")   // line 14
    public synchronized void run() {                                                 // line 15: tác giả chú thích "synchronized chống trùng thêm một lớp"
        Instant windowEnd = Instant.now(clock);                                      // line 16
        Instant windowStart = lastProcessedEnd;                                      // line 17
        lastProcessedEnd = windowEnd;                                                // line 18: đẩy mốc quét lên TRƯỚC khi gửi bất kỳ email nào
        log.info("bat dau cua so {} den {}", windowStart, windowEnd);                // line 19
        List<Invoice> batch = invoices.findByDueAtBetweenAndRemindedAtIsNull(windowStart, windowEnd);   // line 20
        try {                                                                        // line 21
            for (Invoice invoice : batch) {                                          // line 22
                reminderSender.sendAndMark(invoice);                                 // line 23
                log.info("da nhac invoice={} email={} amount={}", invoice.getId(),  // line 24
                        invoice.getCustomerEmail(), invoice.getAmount());           // line 25: log từng hoá đơn ở mức INFO
            }
        } catch (Exception ex) {                                                     // line 27
            log.info("loi khi gui nhac no: {}", ex.getMessage());                    // line 28: chỉ log message, lượt chạy coi như xong
        }
    }
}

@Service
@RequiredArgsConstructor
class ReminderSender {                                                               // line 35

    private final JavaMailSender mailSender;
    private final InvoiceRepository invoices;
    private final Clock clock;

    @Transactional                                                                   // line 41
    public void sendAndMark(Invoice invoice) {                                       // line 42
        mailSender.send(invoice.getCustomerEmail(),                                  // line 43: gửi email TRONG transaction
                "Nhac thanh toan hoa don " + invoice.getId(),
                "So tien con no: " + invoice.getAmount() + " dong");
        invoice.setRemindedAt(Instant.now(clock));                                   // line 46
        invoices.save(invoice);                                                      // line 47: lỗi ở đây sẽ rollback dấu remindedAt, nhưng email đã đi rồi
    }
}

// Invoice { id, customerEmail, dueAt, remindedAt, amount,
//           status: UNPAID | PAID | CANCELLED }   // các trạng thái có sẵn trong entity   // line 52` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  mail:
    host: smtp.provider.internal              # line 4
    port: 587
    username: billing-smtp
    password: \${SMTP_PASSWORD}               # line 7
    properties:
      mail:
        smtp:
          auth: true                          # line 11
          starttls:
            enable: true
  task:
    scheduling:
      pool:
        size: 1                               # line 17
  datasource:
    url: jdbc:postgresql://postgres:5432/billing
    username: billing_user
    password: \${DB_PASSWORD}                 # line 22
    hikari:
      maximum-pool-size: 20

logging:
  level:
    com.example.billing: INFO                 # line 28

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics

# Ghi chu PR:
# - chua dat mail.smtp.connectiontimeout / timeout / writetimeout cho nha cung cap email   # line 38
# - scheduler pool dung chung cho moi job @Scheduled trong ung dung                  # line 39
# - OldFileCleanupJob (@Scheduled cron 2:00 dem, dong bo) quet thu muc file tam,
#   khi thu muc day chay khoang 90 phut moi xong                                     # line 42` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại job nhắc nợ cho đúng (chỉ một pod gửi cho mỗi hoá đơn dù có @Async, mốc quét không mất cửa sổ khi lỗi hoặc restart, lỗi từng email không kéo theo cả lượt, email không nằm trong transaction) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: khách bị nhắc trùng hoặc không bao giờ được nhắc → email đã gửi nhưng dữ liệu quay lại → job quan trọng bị job khác giữ chỗ. @SchedulerLock ở dòng 14 ôm theo method nào: phần việc thật ở luồng nền của @Async, hay chỉ lời gọi async method trả về ngay lập tức? lockAtMostFor PT2M so với lượt chạy 7–12 phút trong mô tả PR thì sao?',
    'Đếm mốc thời gian: lastProcessedEnd được cập nhật ở dòng 18, trước vòng lặp gửi ở dòng 21–26. Nếu email thứ 30 trong số 400 hoá đơn lỗi, catch ở dòng 27–28 làm gì, và lượt chạy sau truy vấn cửa sổ nào — những hoá đơn dueAt trong cửa sổ cũ có còn được thấy không? Biến này nằm ở đâu khi pod restart hoặc pod khác chiếm được khoá?',
    'Nhìn ReminderSender: điều gì không quay ngược lại được khi transaction rollback ở dòng 47? Và câu truy vấn dòng 20 lọc theo những điều kiện nào — hoá đơn đã trả tiền xong trong lúc chờ nhắc có bị gửi thư đòi nợ không?',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: @Async làm lời gọi của @SchedulerLock trả về gần như ngay lập tức và khoá phân tán hết hạn sau 2 phút trong khi việc gửi chạy nền 7–12 phút, nên hai đến ba pod cùng gửi nhắc cho cùng một hoá đơn; mốc quét lastProcessedEnd là biến trong bộ nhớ của từng pod và được đẩy lên trước khi gửi, nên một lỗi giữa lượt hoặc một lần restart là mất vĩnh viễn cả cửa sổ hoá đơn quá hạn; và email được gửi bên trong transaction nên khi rollback, dấu đã nhắc bị quay lại trong khi email đã nằm trong hộp thư khách, lượt sau gửi trùng. Thêm 3 major: một email lỗi kéo sập cả lượt vì catch nằm ngoài vòng lặp, không đặt timeout cho nhà cung cấp email, và truy vấn không lọc trạng thái hoá đơn nên nhắc cả người đã trả tiền. Không approve; đề xuất bản sửa bỏ @Async khỏi method bị khoá, lưu mốc quét xuống PostgreSQL sau khi xong việc và tách việc gửi email khỏi transaction.

### Giải thích thuật ngữ cho người mới

- **@Scheduled với fixedDelay** là lịch chạy lặp lại của Spring: fixedDelay = 300000 nghĩa là "chờ 5 phút tính từ lúc lượt chạy trước kết thúc mới bắt đầu lượt sau". Nếu lượt trước chạy 12 phút thì chu kỳ thật là 17 phút; còn fixedRate là "cứ đúng mỗi 5 phút lại bắn một lượt mới bất kể lượt trước xong chưa" — hai khái niệm này rất dễ nhầm và chọn sai sẽ làm lệch nhịp quét.
- **@Async** là annotation bảo Spring đưa lời gọi sang luồng khác thực thi rồi trả về ngay cho luồng gọi, như thuê thêm nhân viên chạy việc nền. Hệ quả quan trọng: phần bọc bên ngoài method (ví dụ ShedLock) chỉ ôm khoảng thời gian của lời gọi async, tức là gần như không ôm phần việc thật đang chạy ở luồng nền.
- **ShedLock** là thư viện khoá phân tán lưu trong PostgreSQL: pod nhận được khoá thì chạy, pod khác bỏ qua lượt. lockAtMostFor là thời hạn cứng của khoá (quá PT2M là 2 phút thì khoá tự hết hạn dù việc chưa xong); lockAtLeastFor là thời gian giữ tối thiểu dù việc xong sớm (ở đây PT1M là 1 phút). Khoá chỉ có ý nghĩa khi khoảng thời gian được ôm chứa toàn bộ phần việc cần bảo vệ.
- **synchronized** là khoá trong bộ nhớ của đúng một tiến trình Java. Ba pod là ba tiến trình riêng biệt, mỗi pod có một đối tượng job và một monitor riêng, nên synchronized không hề phối hợp được giữa các pod — nó chỉ xếp hàng các lượt gọi trong cùng một pod.
- **Cửa sổ quét và mốc quét (watermark)** giống cách đọc một cuốn nhật ký theo trang: lượt này đọc các hoá đơn có dueAt từ mốc cũ đến hiện tại, rồi ghi lại mốc mới để lượt sau đọc tiếp. Nếu ghi mốc mới xuống bộ nhớ RAM trước khi đọc xong, và máy tắt giữa chừng, vài trang nhật ký chưa đọc sẽ không bao giờ được đọc lại. Mốc quét đúng phải nằm ở nơi bền vững (PostgreSQL) và chỉ tiến lên sau khi đã xử lý xong.
- **Transaction** là nguyên tắc tất cả hoặc không có gì với dữ liệu trong PostgreSQL. Nhưng email đã bay ra ngoài hệ thống thì không có cơ chế nào thu hồi được: mail nằm trong hộp thư khách là sự kiện không thể rollback. Đặt thao tác gửi vào trong transaction vì vậy tạo ra hai tình huống xấu: rollback thì quên mất là đã gửi (lượt sau gửi lại), còn đánh dấu đã gửi trước rồi giao dịch lỗi thì mất luôn lần nhắc.
- **At-least-once** (ít nhất một lần) là cách nghĩ đúng cho việc gửi thông báo: chấp nhận có thể gửi lại khi sự cố xảy ra, nhưng chặn trùng bằng một bản ghi ý định duy nhất cho mỗi hoá đơn và mỗi chu kỳ nhắc, thay vì cố ảo tưởng gửi đúng một lần (exactly-once) qua hai hệ thống không thuộc cùng một transaction.
- **Scheduler pool** là nhóm luồng của Spring chuyên bắn các lượt @Scheduled đúng giờ. Mặc định chỉ có 1 luồng: một job đồng bộ chạy 90 phút sẽ chiếm độc luồng này và mọi job định kỳ khác đều phải xếp hàng chờ, dù job đó có dùng @Async vì ngay cả việc "bắn lượt" cũng chưa đến lượt.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | PaymentReminderJob 13–15 | @SchedulerLock ôm method @Async: lời gọi trả về ngay, ShedLock giữ khoá tối thiểu PT1M rồi nhả trong khi việc gửi ở luồng nền còn chạy 7–12 phút; lockAtMostFor PT2M cũng hết hạn giữa chừng. fixedDelay lại tính từ lúc lời gọi async trả về nên cùng một pod cũng tự chồng lượt | Pod khác giành được khoá sau 1–2 phút và gửi nhắc cho cùng các hoá đơn: khách nhận 2–3 email đòi nợ giống hệt nhau, tốn gấp nhiều lần hạn mức 20 email/giây của nhà cung cấp cho các hoá đơn khác — "ba lớp chống trùng" không lớp nào chống được |
| Blocker | PaymentReminderJob 9, 17–20 | Mốc quét lastProcessedEnd là biến in-memory của từng pod và được đẩy lên trước khi gửi (dòng 18); truy vấn chỉ lấy hoá đơn có dueAt trong cửa sổ [mốc cũ, hiện tại] | Pod restart giữa chừng làm mốc quét khởi tạo lại theo giờ hiện tại nên khoảng trống giữa lượt cũ và lúc khởi động bị bỏ qua; một lỗi ở email thứ 30 trong cửa sổ 400 hoá đơn khiến 370 hoá đơn còn lại không bao giờ được nhắc vì lượt sau bắt đầu từ mốc mới đã đẩy lên — khách quá hạn im lặng, đúng nhóm khách cần nhắc nhất |
| Blocker | ReminderSender 41–47 | Gửi email bên trong @Transactional: giữ kết nối PostgreSQL chờ nhà cung cấp email, và email đã gửi không thể rollback khi dòng 47 lỗi hoặc tiến trình chết trước commit | Dấu remindedAt bị quay lại như chưa từng nhắc trong khi email đã tới hộp thư khách: lượt sau gửi trùng; nếu sửa bằng cách đánh dấu trước rồi mới gửi thì lỗi ở bước gửi lại làm mất lần nhắc. Đây là ranh giới không thể nguyên tử hoá giữa PostgreSQL và email |
| Major | PaymentReminderJob 21–28 | try/catch bọc ngoài toàn bộ vòng lặp: một email lỗi (hộp thư không tồn tại, nhà cung cấp trả 5xx cho một địa chỉ) là dừng cả lượt, các hoá đơn phía sau trong cùng cửa sổ bị bỏ qua và chỉ có một dòng log.info message không stack trace | Ở đợt cuối tháng 40.000 hoá đơn, vài chục hộp thư hỏng đầu cửa sổ có thể làm mất hàng nghìn lần nhắc hợp lệ mà không ai biết để xử lý — thiếu cách ly lỗi theo từng hoá đơn |
| Major | application.yml 11, 38 | Chưa đặt connectiontimeout, timeout và writetimeout cho SMTP của nhà cung cấp | Một phiên kết nối treo lên nhà cung cấp chậm sẽ giữ luồng gửi và cả kết nối PostgreSQL trong transaction (ReminderSender) theo mà không có mốc dừng xác định; executor chỉ có vài luồng nên hàng đợi nhắc nghẽn dần, phá vỡ SLA 10 phút |
| Major | PaymentReminderJob 20, 52 | Truy vấn chỉ lọc theo dueAt trong cửa sổ và remindedAt là null, không lọc status trong khi entity có sẵn UNPAID, PAID, CANCELLED | Hoá đơn khách vừa thanh toán xong lúc 09:02 nhưng job quét 09:05 vẫn gửi thư "chưa thanh toán" đòi số tiền đã trả; hoá đơn đã huỷ cũng bị nhắc — sai nghiệp vụ và uy tín trực tiếp với khách |
| Minor | PaymentReminderJob 15 | Tác giả chú thích synchronized là lớp chống trùng thứ ba | synchronized chỉ hoạt động trong một tiến trình Java: mỗi pod có monitor riêng nên không ngăn được pod khác chạy song song; comment sai phạm vi bảo vệ khiến người đọc sau tưởng hệ thống đã an toàn |
| Minor | PaymentReminderJob 24–25 | Log INFO từng hoá đơn kèm email khách hàng và số tiền còn nợ | Đêm cuối tháng sinh thêm khoảng 40.000 dòng log chứa dữ liệu cá nhân và tài chính, làm phình hệ thống log và lộ thông tin nợ của khách cho bất kỳ ai đọc được log |
| Minor | PaymentReminderJob 20 | findByDueAtBetween dùng BETWEEN bao gồm cả hai đầu mút, trong khi cửa sổ liên tiếp được chia theo mốc [cũ, hiện tại] | Hoá đơn có dueAt trùng đúng mốc chia cửa sổ có thể được thấy ở hai lượt liên tiếp (hoặc bị sót tuỳ cách tính inclusive ở đầu còn lại), thay vì quy ước nửa mở [start, end) không trùng không sót |

### Bản sửa đề xuất

~~~java
@Component
@RequiredArgsConstructor
public class PaymentReminderJob {

    private final InvoiceRepository invoices;
    private final ReminderSender sender;
    private final CheckpointStore checkpoints;
    private final Clock clock;

    @Scheduled(cron = "0 */5 * * * *", zone = "Asia/Ho_Chi_Minh", scheduler = "reminderScheduler")
    @SchedulerLock(name = "paymentReminder", lockAtMostFor = "PT15M", lockAtLeastFor = "PT4M")
    public void run() {
        var state = checkpoints.load("payment-reminder");
        Instant windowEnd = Instant.now(clock);
        var chunk = invoices.findDueInWindow(state.lastEnd(), windowEnd, 0, 500);
        while (!chunk.isEmpty()) {
            for (var invoice : chunk) sender.sendOne(invoice);
            chunk = invoices.findDueInWindow(state.lastEnd(), windowEnd, chunk.nextAfterId(), 500);
        }
        checkpoints.advanceTo("payment-reminder", windowEnd);
    }
}
~~~

- **Bỏ @Async khỏi method bị ShedLock ôm** và cho lượt chạy đồng bộ từ đầu đến cuối trên luồng của reminderScheduler: khi đó khoảng thời gian ShedLock bảo vệ chứa toàn bộ việc gửi. lockAtMostFor đặt PT15M (lớn hơn thời gian chạy tối đa ước tính 12 phút cộng biên an toàn) và lockAtLeastFor PT4M (nhỏ hơn chu kỳ 5 phút để lượt kế tiếp không bị lỡ oan). Cron tường minh theo Asia/Ho_Chi_Minh và không còn fixedDelay bị tính sai do async trả về tức thì.
- **Mốc quét bền vững, chỉ tiến sau khi xong**: lastEnd được đọc từ bảng checkpoint trong PostgreSQL đầu lượt và chỉ advanceTo(windowEnd) sau khi toàn bộ cửa sổ gửi xong. Pod restart đọc lại đúng mốc cũ nên không mất cửa sổ; lỗi giữa lượt thì mốc không tiến, lượt sau quét lại cửa sổ đó. Gửi theo từng mẻ 500 hoá đơn để bộ nhớ không phình ở đêm cuối tháng; nhắc trùng khi quét lại được chặn ở tầng dưới.
- **Gửi email ngoài transaction, chống trùng bằng bản ghi ý định**: ReminderSender.sendOne() trước hết ghi một bản ghi nhắc với unique(invoice_id, chu kỳ) và commit riêng (nếu đã tồn tại thì bỏ qua, coi như đã xử lý), rồi mới gửi email ngoài transaction, cuối cùng cập nhật trạng thái SENT. Lỗi ở một hoá đơn được ghi FAILED theo từng hoá đơn rồi đi tiếp, không kéo theo cả lượt. Email có thể bị gửi lại sau sự cố giữa chừng (at-least-once) nhưng không bao giờ tạo hai bản ghi nhắc cho cùng một hoá đơn và chu kỳ.
- **Lọc đúng nghiệp vụ**: truy vấn cửa sổ dùng nửa mở dueAt từ mốc cũ đến trước windowEnd và chỉ lấy status UNPAID hoặc OVERDUE chưa có bản ghi nhắc; hoá đơn vừa trả tiền hoặc đã huỷ không còn bị gọi tên.
- **Cấu hình đặt ở yml và bean**: đặt mail.smtp.connectiontimeout, timeout, writetimeout ở mức giây, và định nghĩa hai bean TaskScheduler riêng — reminderScheduler (2 luồng) cho job nhắc nợ và scheduler riêng cho OldFileCleanupJob chạy 90 phút — bằng thuộc tính scheduler trên từng @Scheduled, để job dọn file không bao giờ giữ chỗ của job nhắc nợ.
- **Log gọn và đủ dùng**: chỉ log INFO khi bắt đầu và kết thúc lượt kèm số lượng, log ERROR kèm stack trace khi một hoá đơn gửi lỗi (ghi theo invoice id, không ghi email và số tiền).

### Test cần thêm trước khi approve

- **Test hai pod tranh nhau gửi**: dựng hai instance job dùng chung PostgreSQL, cho mail sender giả lập chậm (mỗi email 200 ms, cả lượt khoảng 20 giây), kích hoạt đồng thời; assert chỉ một instance thực sự gửi và mỗi hoá đơn có đúng một bản ghi nhắc.
- **Test restart giữa lượt**: cho job chạy được nửa cửa sổ (ví dụ môi trường giả lập ném lỗi ở hoá đơn thứ 30), khởi động lại instance mới từ mốc checkpoint cũ; assert các hoá đơn còn lại trong cửa sổ vẫn được nhắc và không hoá đơn nào bị mất.
- **Test lỗi từng email**: cấu hình một hoá đơn có hộp thư không tồn tại ở giữa batch; assert các hoá đơn trước và sau vẫn được nhắc, hoá đơn lỗi có trạng thái FAILED để thử lại, và mốc quét vẫn tiến sau khi lượt kết thúc.
- **Test email đi rồi mà lưu dữ liệu lỗi**: ép bước cập nhật trạng thái SENT ném lỗi sau khi email đã gửi; assert lượt chạy lại không gửi email thứ hai cho cùng hoá đơn nhờ bản ghi ý định unique.
- **Test hoá đơn đã kết thúc**: một hoá đơn chuyển PAID và một hoá đơn CANCELLED nằm trong cửa sổ quét; assert cả hai đều không nhận email nhắc, còn hoá đơn UNPAID quá hạn vẫn nhận.
- **Test job khác giữ scheduler**: cho OldFileCleanupJob giả lập chạy 90 phút (rút ngắn trong test), assert lượt nhắc nợ vẫn được bắn đúng nhịp 5 phút nhờ scheduler pool riêng.
- **Test nhà cung cấp treo**: mail sender giả lập treo 60 giây cho một email; assert timeout ở mức giây cắt đứt, hoá đơn đó chuyển FAILED và lượt chạy hoàn thành phần còn lại.

### Cách viết comment review

- Blocker: "Phần việc bị ShedLock ôm ở đây là lời gọi @Async trả về ngay lập tức, còn việc gửi thật chạy nền 7–12 phút trong khi khoá tối đa chỉ PT2M: pod khác sẽ giành khoá và gửi trùng. Bỏ @Async khỏi method này, đặt lockAtMostFor lớn hơn thời gian chạy như bản sửa."
- Blocker: "lastProcessedEnd nằm trong RAM từng pod và được đẩy lên ở dòng 18 trước khi gửi: một lỗi giữa vòng lặp là mất cả cửa sổ vì câu truy vấn lượt sau bắt đầu từ mốc mới. Lưu mốc này xuống PostgreSQL, chỉ tiến lên sau khi gửi xong toàn bộ cửa sổ."
- Blocker: "Email gửi trong transaction thì không rollback được: DB quay lại remindedAt nhưng thư đã tới hộp khách. Ghi bản ghi ý định và commit trước, gửi email ngoài transaction, cập nhật SENT sau như bản sửa."
- Major: "catch nằm ngoài vòng lặp khiến một hộp thư hỏng giết cả lượt và các hoá đơn phía sau. Cách ly lỗi theo từng hoá đơn, ghi FAILED và đi tiếp."
- Khen phần làm tốt (ý tưởng dùng ShedLock đúng hướng, có Clock với ZoneId tường minh, đánh dấu remindedAt để không nhắc lại) và đề nghị pair về ranh giới giữa phần việc đồng bộ trong khoá và phần việc bất đồng bộ phía sau trước khi sửa tiếp.

> Senior tip: Mọi job có tác dụng phụ ra bên ngoài (email, SMS, gọi API đối tác) mình đều thiết kế theo nguyên tắc không thể gửi đúng một lần: ghi ý định vào PostgreSQL và commit trước, làm việc bên ngoài transaction, rồi cập nhật kết quả; sự cố giữa chừng thì chấp nhận gửi lại nhưng chặn trùng bằng khoá duy nhất của ý định. Thêm hai thói quen: mốc quét của job là dữ liệu bền vững, tiến lên sau cùng chứ không bao giờ là biến RAM được đẩy lên đầu lượt; và khoá phân tán chỉ đáng giá khi nó ôm trọn phần việc đồng bộ — hễ thấy @Async xuất hiện cùng một method với @SchedulerLock là mình dừng lại hỏi ngay phần việc thật đang chạy ở đâu, trên luồng của ai.`,
  rubric: [
    'Chỉ ra @Async khiến ShedLock chỉ ôm lời gọi trả về tức thì và lockAtMostFor PT2M hết hạn giữa lượt 7–12 phút nên các pod gửi nhắc trùng nhau, đề xuất bỏ @Async khỏi method bị khoá và đặt thời hạn khoá lớn hơn thời gian chạy',
    'Chỉ ra mốc quét lastProcessedEnd nằm trong bộ nhớ từng pod và được đẩy lên trước khi gửi nên lỗi giữa lượt hoặc restart làm mất vĩnh viễn cửa sổ hoá đơn, đề xuất lưu checkpoint trong PostgreSQL và chỉ tiến mốc sau khi xử lý xong',
    'Chỉ ra gửi email trong transaction không rollback được phía email khi dữ liệu quay lại khiến lượt sau gửi trùng, đề xuất ghi bản ghi ý định commit trước rồi gửi ngoài transaction và cập nhật trạng thái sau',
    'Chỉ ra catch ngoài vòng lặp khiến một email lỗi kéo sập cả lượt và mất các hoá đơn phía sau, đề xuất cách ly lỗi theo từng hoá đơn và ghi trạng thái FAILED',
    'Chỉ ra truy vấn không lọc trạng thái hoá đơn nên nhắc cả người đã trả tiền hoặc hoá đơn đã huỷ, đề xuất chỉ quét hoá đơn còn nợ trong cửa sổ nửa mở',
    'Chỉ ra chưa đặt timeout cho nhà cung cấp email và scheduler pool dùng chung 1 luồng bị job dọn file 90 phút giữ chỗ, đề xuất đặt timeout và tách scheduler pool riêng cho job nhắc nợ',
    'Đề xuất test: hai pod tranh gửi với mail chậm chỉ gửi một lần, restart giữa lượt không mất cửa sổ, một email lỗi không kéo theo cả batch, lỗi sau khi gửi không bị gửi lại',
  ],
  tags: ['code-review', 'scheduled', 'async', 'shedlock', 'checkpoint', 'watermark', 'transaction', 'email', 'dual-write', 'timeout', 'scheduler-pool', 'exception-handling', 'pull-request'],
},
{
  id: 'lab-review-012',
  category: 'review',
  title: 'PR "Cache Redis cho trang sản phẩm (bản làm lại): warm-up, negative cache và xoá cache"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Storefront** của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, một cụm Redis 7 dùng chung cho ba service, 3 pod sau load balancer). Trang chi tiết sản phẩm chậm (p95 khoảng 480 ms) nên một dev mid mở PR "làm lại cache" bằng Spring Cache: thêm negative cache cho sản phẩm chưa tồn tại, thêm bước warm-up nạp sẵn toàn bộ danh mục lúc khởi động, và tự xoá cache bằng RedisTemplate khi đổi giá. CI xanh (unit test dùng cache giả trong RAM). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; ngày mai có đợt sale lớn dự kiến khoảng 8.000 request mỗi phút vào trang sản phẩm, danh mục hiện có khoảng 42.000 sản phẩm với hai ngôn ngữ tiếng Việt và tiếng Anh. Redis dùng chung có giới hạn bộ nhớ 2 GB, chính sách allkeys-lru (đầy bộ nhớ thì tự đuổi các entry ít dùng nhất).

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phỏng vấn phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (khách nhìn thấy giá và trạng thái sai, lỗi chỉ nổ khi hai service dùng chung Redis, pod khởi động lại giữa đợt sale) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7412.md', lang: 'text', content: `PR #7412  perf(product): lam lai cache Redis cho trang san pham (warm-up + negative cache + manual evict)
Author: tuan.le   Reviewers: ban, lead.minh   Base: release/2026.12

## What
- ProductService.getProduct(productId, localeTag): @Cacheable(value = "product", key = "p:<locale>:<id>")
- San pham khong ton tai thi tra null de cache lai trang 404 (negative cache), TTL dung chung 30 phut
- ProductService.updatePrice(): luu gia moi xuong PostgreSQL roi dung RedisTemplate.delete() de xoa cache
- ProductService.warmUp(): @PostConstruct nap san 42.000 san pham vao Redis luc khoi dong
- Redis dung chung cung catalog-api va storefront-bff (cung database 0); hai service do cung dung ten cache "product"

## Why
- Trang chi tiet san pham p95 = 480 ms, ~70% thoi gian o DB query.
- Sale lon ngay mai: du kien ~8.000 request/phut; danh muc ~42.000 san pham, 2 ngon ngu (vi-VN, en-US).
- Moi entry cache chua ca mo ta HTML dai va anh thumbnail dang base64 (trung binh ~150 KB/entry).
- Redis dung chung: maxmemory 2 GB, chinh sach allkeys-lru.

## Notes
- CI xanh: unit test dung SimpleCacheManager trong RAM, mock repository, chi goi getProduct() voi 1 san pham co that.
- Test tay local (1 pod, Redis rieng tren may): doi gia xong thay gia moi; warm-up chay xong trong vai giay voi du lieu mau nho.
- Chua test khi 3 service dung chung 1 Redis; chua do hit rate, dung luong entry, hay thoi gian warm-up voi 42.000 san pham that.
- Log staging ghi thay locale den dang "vi", "vi-VN", "vi_VN", "VI-VN" lan nhau.`,
    },
    { name: 'ProductService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ProductService {

    private static final List<String> SUPPORTED_LOCALES = List.of("vi-VN", "en-US");  // line 7

    private final ProductRepository products;          // Spring Data JPA
    private final RedisTemplate<String, String> redis; // dung de xoa cache va warm-up thu cong
    private final ObjectMapper objectMapper;           // ObjectMapper rieng cho warm-up

    @Cacheable(value = "product", key = "'p:' + #localeTag + ':' + #productId")        // line 14
    public ProductView getProduct(Long productId, String localeTag) {                    // line 15
        return products.findById(productId)                                              // line 16
                .map(p -> toView(p, localeTag))
                .orElse(null);   // line 18: khong thay thi tra null de cache lai trang 404
    }

    private ProductView toView(Product p, String localeTag) {                            // line 21
        // entry chua ca mo ta HTML dai va anh base64: trung binh ~150 KB / san pham       // line 22
        return new ProductView(p.getId(), p.getName(localeTag), p.getPrice(), p.getCurrency(),   // line 23
                p.getStatus(), p.getDescriptionHtml(), p.getImageBase64(), localeTag);
    }

    @Transactional                                                                       // line 27
    public void updatePrice(Long productId, BigDecimal newPrice) {                       // line 28
        Product p = products.findById(productId).orElseThrow();
        p.setPrice(newPrice);                                                            // line 30
        products.save(p);                                                                // line 31
        for (String tag : SUPPORTED_LOCALES) {                                           // line 32
            redis.delete("p:" + tag + ":" + productId);   // line 33: xoa bang RedisTemplate truc tiep
        }
    }

    @Transactional                                                                       // line 37
    public void updateStatus(Long productId, ProductStatus status) {                     // line 38
        Product p = products.findById(productId).orElseThrow();
        p.setStatus(status);                                                             // line 40
        products.save(p);                                                                // line 41
        // khong co dong nao xoa cache "product" o day (ngung kinh doanh / len ke lai)     // line 42
    }

    @PostConstruct                                                                       // line 45
    public void warmUp() {                                                               // line 46
        List<Product> all = products.findAll();                                          // line 47: ~42.000 san pham
        for (Product p : all) {                                                          // line 48
            for (String tag : SUPPORTED_LOCALES) {                                       // line 49
                try {
                    String json = objectMapper.writeValueAsString(toView(p, tag));       // line 51
                    redis.opsForValue().set("p:" + tag + ":" + p.getId(), json,           // line 52
                            Duration.ofDays(365));                                       // line 53
                } catch (JsonProcessingException e) {
                    throw new IllegalStateException("warm-up failed", e);                // line 55
                }
            }
        }
    }
}

// DTO duoc cache: chua ca mo ta HTML va anh base64                                    // line 59
public record ProductView(Long id, String name, BigDecimal price, String currency,      // line 60
        ProductStatus status, String descriptionHtml, String imageBase64, String localeTag) {}

// Controller nhan locale dang chuoi tho tu request roi truyen thang xuong service:     // line 64
//   @GetMapping("/{id}") ProductView detail(@PathVariable Long id,
//          @RequestParam String locale) {            // vi / vi-VN / vi_VN deu qua day
//       return service.getProduct(id, locale);       // tra thang ProductView ve client
//   }` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  cache:
    type: redis                        # line 4
    redis:
      use-key-prefix: true             # line 6
      time-to-live: 30m                # line 8
      cache-null-values: true          # line 9
  data:
    redis:
      host: redis.shared.internal      # line 12
      port: 6379
      database: 0                      # line 14: dung chung voi catalog-api va storefront-bff
      timeout: 2000ms                  # line 15
  datasource:
    url: jdbc:postgresql://postgres:5432/catalog
    username: catalog_user
    password: \${DB_PASSWORD}          # line 19

logging:
  level:
    org.springframework.cache: DEBUG   # line 23

# Ghi chu PR:
# - chua co bean RedisCacheManager tuy chinh theo tung cache (TTL cho entry null, serializer)
# - catalog-api va storefront-bff cung dat ten cache la "product" tren cung Redis nay
# - Redis shared: maxmemory 2 GB, allkeys-lru (day thi tu duoi entry it dung nhat)` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần cache cho trang sản phẩm cho đúng (tách không gian khoá theo từng service và phiên bản dữ liệu, xoá cache đúng khoá thật khi đổi giá và đổi trạng thái, thời gian sống ngắn riêng cho mục không tồn tại, warm-up không chặn khởi động và ghi đúng định dạng, thu nhỏ giá trị cache) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: khách nhìn thấy sai dữ liệu (giá cũ, sản phẩm đã ngừng kinh doanh vẫn mua được, sản phẩm mới tạo vẫn báo 404) → lỗi khi hai service dùng chung một Redis → pod khởi động không kịp giữa đợt sale. Khoá cache thật trong Redis có dạng gì khi use-key-prefix bật: "p:vi-VN:123" hay có thêm tiền tố tên cache ở đầu? Lệnh redis.delete ở dòng 33 xoá đúng khoá đó không?',
    'Ba service cùng đặt tên cache là "product" trên cùng database 0: hai service ghi hai kiểu dữ liệu khác nhau vào đúng một ngăn tủ thì service còn lại đọc được gì? Còn đường ghi updateStatus ở dòng 37–42 thì ai xoá bản sao cũ? Mục không tồn tại được cache với TTL bao lâu, và sản phẩm được tạo mới ngay sau lần dò lỗi đầu tiên thì bao giờ mới nhìn thấy được?',
    'Warm-up chạy ở @PostConstruct với 42.000 sản phẩm nhân hai ngôn ngữ: pod mất bao lâu mới sẵn sàng, và một lỗi ghi Redis lúc warm-up thì chuyện gì xảy ra với tiến trình khởi động? Khoá và định dạng warm-up tự ghi có khớp với khoá và định dạng @Cacheable đọc không? Mỗi entry khoảng 150 KB, warm-up ghi 2 locale cho mỗi sản phẩm thành 84.000 entry: tổng dung lượng là bao nhiêu GB, so với giới hạn 2 GB của Redis dùng chung?',
  ],
  answer: `**Tóm tắt:** PR tưởng đã xử lý xoá cache nhưng có 3 blocker: ba service dùng chung tên cache "product" trên cùng Redis nên đọc nhầm dữ liệu của nhau, lệnh xoá cache viết sai khoá thật nên xoá hụt lặng lẽ và giá cũ sống tiếp, và đổi trạng thái sản phẩm không xoá cache nên sản phẩm đã ngừng kinh doanh vẫn hiện nút mua. Thêm 3 major: negative cache giữ trang 404 suốt 30 phút cho sản phẩm vừa tạo, warm-up đồng bộ lúc khởi động chặn pod tới khi nạp xong 84.000 entry (thời gian chưa đo trong PR) mà còn ghi sai khoá và sai định dạng nên thực ra không làm nóng được gì, và giá trị cache phình tới khoảng 12,6 GB (84.000 entry × ~150 KB, gồm cả 2 locale) trên Redis chỉ chứa 2 GB dùng chung. Không approve; đề xuất bản sửa tách không gian khoá, xoá cache qua CacheManager và thu nhỏ DTO.

### Giải thích thuật ngữ cho người mới

- **Cache name (tên cache) và namespace (không gian tên)** giống như tên ngăn tủ trong một kho chung: Redis là một tủ hồ sơ khổng lồ chỉ phân biệt bằng nhãn khoá. Nếu ba service cùng dán nhãn "product" cho hai loại giấy tờ khác nhau, người sau mở ngăn lấy nhầm giấy của người trước. Tách namespace nghĩa là mỗi service dùng tên ngăn riêng, ví dụ "storefront-product-v2".
- **Khoá thật trong Redis khi dùng Spring Cache**: với cấu hình use-key-prefix, khoá lưu thật là tên cache cộng hai dấu hai chấm cộng khoá của bạn, ví dụ "product::p:vi-VN:123" chứ không phải "p:vi-VN:123". Xoá bằng một khoá không khớp thì Redis trả về "không xoá được gì" một cách lặng lẽ, không ném lỗi — đây là loại lỗi nguy hiểm vì nhìn code tưởng đã xử lý.
- **Negative cache** là việc cố ý cache cả kết quả "không tồn tại" để lần dò tiếp theo khỏi đánh vào PostgreSQL. Nó chỉ nên sống ngắn (vài chục giây đến một phút): sản phẩm vừa được tạo qua đợt nhập dữ liệu mà trang vẫn báo 404 thì khách và đội vận hành đều tưởng hệ thống hỏng.
- **Warm-up** là nạp sẵn dữ liệu vào cache trước khi có khách, để những request đầu tiên không phải chịu độ trễ đọc cơ sở dữ liệu. Warm-up đúng phải ghi đúng khoá, đúng định dạng và đúng thời gian sống như đường đọc bình thường, và không được chặn tiến trình khởi động.
- **TTL (time to live)** là hạn sống của mỗi mục cache; hết hạn thì mục tự bị xoá. TTL dài là con dao hai mặt: đỡ phải xoá thủ công, nhưng cũng giữ dữ liệu cũ lâu hơn.
- **maxmemory và allkeys-lru**: Redis tự đặt trần bộ nhớ (ở đây 2 GB); khi đầy, chính sách allkeys-lru cho phép nó tự đuổi bất kỳ khoá nào ít được dùng gần đây, kể cả khoá nóng của service khác dùng chung Redis. Cache phình quá trần vì vậy không chỉ làm cache của mình kém hiệu quả mà còn đuổi dữ liệu của service bên cạnh.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | application.yml 12–14, ProductService 14 | Ba service dùng chung một Redis, cùng database 0, cùng đặt tên cache là "product" trong khi DTO và đơn vị tiền của mỗi service khác nhau | Hai service ghi và đọc vào đúng cùng một khoá thật: trang sản phẩm đọc nhầm JSON của storefront-bff, hiện giá 0 hoặc sai đơn vị, hoặc ném lỗi ép kiểu giữa đợt sale — lỗi không xuất hiện khi test một mình trên Redis riêng |
| Blocker | ProductService 32–33 | Xoá cache bằng redis.delete với khoá "p:<locale>:<id>", trong khi khoá thật do Spring Cache ghi là "product::p:<locale>:<id>" vì use-key-prefix bật | Lệnh xoá không khớp khoá nào nên lặng lẽ không xoá được gì: giá cũ vẫn nằm trong Redis suốt TTL 30 phút dù code trông như đã xử lý, khách tiếp tục thấy giá trước khuyến mãi |
| Blocker | ProductService 37–42 | updateStatus đổi trạng thái sản phẩm (ngừng kinh doanh, lên kệ lại) mà không xoá cache ở bất kỳ dòng nào | Bản sao trong cache vẫn ghi ACTIVE kèm nút mua: khách bấm mua sản phẩm đã ngừng kinh doanh, tạo đơn nháp rồi bị chặn ở khâu sau hoặc khiếu nại; đổi tên và ảnh sản phẩm cũng rơi vào đúng tình trạng này |
| Major | ProductService 18, application.yml 8–9 | Sản phẩm không tồn tại được cache null với TTL dùng chung 30 phút bằng với dữ liệu thật | Bot hoặc sitemap dò SKU trước khi đợt nhập hàng chạy: khách vào sau khi sản phẩm đã được tạo vẫn nhận 404 tới gần hết 30 phút, ngay đầu đợt sale mà đội vận hành nhìn PostgreSQL thấy dữ liệu đã có |
| Major | ProductService 45–56 | Warm-up đồng bộ trong @PostConstruct quét 42.000 sản phẩm nhân 2 ngôn ngữ, lỗi ghi thì ném exception làm hỏng khởi động; đồng thời tự ghi JSON thô bằng RedisTemplate với khoá thiếu tiền tố và TTL 365 ngày, không qua RedisCacheManager | Mỗi lần deploy hoặc restart, pod phải chờ nạp xong 84.000 entry mới khởi động xong (PR chưa đo thời gian này) và một lỗi Redis lúc warm-up là pod không lên được; tệ hơn, entry warm-up nằm ở khoá và định dạng khác hẳn đường đọc của @Cacheable nên không làm nóng được lần gọi thật nào mà chỉ tốn bộ nhớ Redis |
| Major | ProductService 21–23, application.yml (ghi chú) | Giá trị cache chứa cả mô tả HTML và ảnh base64, trung bình khoảng 150 KB mỗi entry: 42.000 sản phẩm × 2 locale = 84.000 entry, nhân lên khoảng 12,6 GB | Vượt trần maxmemory 2 GB của Redis dùng chung ngay từ đợt warm-up đầu tiên: Redis liên tục đuổi entry theo allkeys-lru, kể cả khoá nóng của chính trang sản phẩm và của hai service bên cạnh; hit rate sụt, PostgreSQL bị đánh lại đúng giờ cao điểm |
| Minor | ProductService 14–15, PR-7412 | Khoá cache dùng locale dạng chuỗi thô từ request, trong khi log ghi nhận các dạng "vi", "vi-VN", "vi_VN", "VI-VN" đều tồn tại | Cùng một ngôn ngữ bị chia thành nhiều khoá khác nhau: hit rate bị chia nhỏ, mỗi biến thể tự nạp một bản sao và tự hết hạn riêng, khó đo lường và khó xoá cho sạch |
| Minor | ProductService 18, controller ở cuối file | Method trả null cho sản phẩm không tồn tại và controller trả thẳng kết quả về client | Tầng trên khó phân biệt "chưa có dữ liệu" với lỗi thật; chỉ cần một caller truy cập trường của kết quả null là ném NullPointerException trả 500 thay vì mã 404 đúng nghiệp vụ |

### Bản sửa đề xuất

~~~java
@Service @RequiredArgsConstructor
public class ProductService {
    private static final List<String> SUPPORTED = List.of("vi-VN", "en-US");
    private final ProductRepository products;
    private final CacheManager caches;

    @Cacheable(value = "storefront-product-v2", key = "#productId + ':' + #locale")
    public ProductView getProduct(long productId, String locale) {
        return products.findById(productId)
                .map(p -> ProductView.of(p, locale))   // DTO gon: khong chua HTML dai va anh base64
                .orElseThrow(() -> new ProductNotFoundException(productId));
    }
    @Transactional public void updatePrice(long id, BigDecimal price) {
        products.findById(id).orElseThrow().setPrice(price); evictAllLocales(id);
    }
    @Transactional public void updateStatus(long id, ProductStatus s) {
        products.findById(id).orElseThrow().setStatus(s); evictAllLocales(id);
    }
    private void evictAllLocales(long id) {
        var c = caches.getCache("storefront-product-v2");
        SUPPORTED.forEach(tag -> c.evict(id + ":" + tag));  // qua CacheManager: dung khoac that co tien to
    }
    @EventListener(ApplicationReadyEvent.class) @Async("warmUpExecutor")
    public void warmUpAsync() {
        var c = caches.getCache("storefront-product-v2");
        products.findAllLight().forEach(p -> SUPPORTED.forEach(tag ->
                c.put(p.getId() + ":" + tag, ProductView.of(p, tag))));  // cung dinh dang, cung TTL 30 phut
    }
}
~~~

- **Tách namespace và phiên bản cho từng service**: tên cache riêng theo service kèm số phiên bản ("storefront-product-v2") trên Redis dùng chung, và đổi sang tên mới mỗi khi đổi cấu trúc DTO. Như vậy catalog-api và storefront-bff không bao giờ đọc nhầm giấy của nhau, kể cả trong lúc triển khai cuộn (rolling deploy) khi bản cũ và bản mới cùng chạy. Nếu có điều kiện, tách hẳn Redis database hoặc cụm Redis riêng cho dữ liệu dính tiền.
- **Xoá cache qua CacheManager với đúng khoá SpEL**: evictAllLocales() gọi cache.evict() bằng đúng biểu thức khoá của @Cacheable, để Spring tự cộng tiền tố tên cache. Mọi đường ghi làm thay đổi dữ liệu hiển thị — giá, trạng thái, tên, ảnh — đều phải đi qua hàm xoá này; updateStatus và đổi tên không còn là vùng trống. Thứ tự đúng là xoá cache sau khi transaction commit (đăng ký afterCommit), không phải xoá ngay trong transaction chưa commit: nếu xoá trước commit, một request khác có thể đọc giá cũ từ PostgreSQL và ghi lại vào cache trước khi giá mới kịp commit.
- **Negative cache TTL ngắn và riêng (nếu còn giữ negative cache)**: mục không tồn tại phải được cache riêng với TTL khoảng 60 giây bằng withCacheConfiguration trong bean RedisCacheManager, thay vì dùng chung TTL 30 phút với dữ liệu thật. Muốn vậy method phải trả null trên một cache riêng dành cho mục không tồn tại rồi controller ánh xạ kết quả null thành 404; đoạn code ở trên ném ProductNotFoundException thì exception không được cache nên không còn negative cache nào để đặt TTL (đánh đổi: mỗi lần dò SKU chưa có lại tốn một lần vào PostgreSQL). Sản phẩm vừa nhập vẫn có thể báo 404 tối đa một phút, đủ để chặn bot dò SKU mà không giữ lỗi cả buổi sale.
- **Warm-up chạy sau khi sẵn sàng, đi qua cùng CacheManager**: nghe ApplicationReadyEvent và chạy bất đồng bộ trên executor riêng, ghi bằng cache.put() nên khoá, định dạng Jackson và TTL khớp hệt đường đọc thật. Lỗi warm-up chỉ log cảnh báo chứ không giết tiến trình khởi động; kiểm chứng bằng hit rate sau warm-up chứ không tin vào số dòng đã nạp.
- **Thu nhỏ giá trị cache**: DTO chỉ giữ phần trang sản phẩm thật sự cần ngay (tên, giá, tiền tệ, trạng thái, đường dẫn ảnh CDN); mô tả HTML dài và ảnh base64 bỏ ra khỏi cache, tải riêng khi cần hoặc để client tải ảnh trực tiếp từ CDN. Entry từ khoảng 150 KB xuống dưới 2 KB thì 84.000 entry (42.000 sản phẩm × 2 locale) chỉ tốn dưới 170 MB, nằm gọn trong trần 2 GB và không còn đuổi khoá của service khác.
- **Chuẩn hoá locale ở biên API**: ánh xạ mọi dạng đầu vào ("vi", "vi_VN", "VI-VN") về một trong hai mã chuẩn của enum SupportedLocale trước khi vào service; khoá cache chỉ còn đúng hai biến thể cho mỗi sản phẩm, dễ đo hit rate và xoá cho hết.

### Test cần thêm trước khi approve

- **Test hai service dùng chung Redis**: dựng đúng topology production (hai DTO, một Redis, database 0), ghi entry từ service còn lại rồi gọi getProduct(); assert không đọc nhầm dữ liệu và không lỗi ép kiểu. Test này bắt lỗi va chạm namespace mà unit test một service không bao giờ thấy.
- **Test xoá cache thật sự có hiệu lực**: sau updatePrice() và updateStatus(), gọi lại getProduct() ở cả hai locale và assert thấy giá mới và trạng thái mới, đồng thời đếm số lần repository bị gọi để chứng minh bản sao cũ đã bị xoá chứ không phải vô tình hết TTL.
- **Test negative cache**: gọi SKU chưa tồn tại, tạo sản phẩm, gọi lại sau khi TTL ngắn của mục 404 hết (đặt 1 giây trong test); assert lần gọi tiếp theo thấy sản phẩm thật thay vì 404 suốt 30 phút.
- **Test warm-up**: khởi động pod với Redis trống, assert tiến trình sẵn sàng ngay (warm-up không chặn khởi động), sau warm-up các lần gọi đầu tiên đều là cache hit với đúng số lần đọc PostgreSQL bằng 0; ép một lỗi ghi Redis trong lúc warm-up và assert pod vẫn lên được.
- **Test dung lượng entry**: đo kích thước trung bình của giá trị cache và tính tổng với 42.000 sản phẩm; assert tổng nằm trong trần bộ nhớ Redis dùng chung kèm biên an toàn cho hai service còn lại.
- **Test chuẩn hoá locale**: gọi lần lượt với "vi", "vi-VN", "vi_VN"; assert cả ba dùng chung một khoá và repository chỉ bị gọi một lần.

### Cách viết comment review

- Blocker: "Ba service đang dùng chung tên cache 'product' trên cùng Redis DB 0, DTO khác nhau nên sẽ đọc nhầm JSON của nhau. Đề xuất tách namespace theo service kèm phiên bản như bản sửa attached."
- Blocker: "Khoá thật trong Redis là 'product::p:vi-VN:<id>' nhưng redis.delete ở dòng 33 xoá khoá 'p:vi-VN:<id>' nên không khớp và lặng lẽ không xoá được gì. Xoá qua CacheManager.evict đúng biểu thức khoá SpEL sẽ tự khớp tiền tố."
- Blocker: "updateStatus() không có dòng xoá cache nào: sản phẩm đã ngừng kinh doanh vẫn hiện nút mua từ bản sao cũ. Mọi đường ghi (giá, trạng thái, tên) cần đi qua cùng một hàm evict như bản sửa."
- Major: "Negative cache dùng chung TTL 30 phút sẽ giữ 404 cho sản phẩm vừa nhập cả buổi. Tách cache cho mục không tồn tại với TTL khoảng 60 giây."
- Major: "Warm-up @PostConstruct chặn khởi động tới khi nạp xong 84.000 entry mỗi lần deploy, lỗi ghi là hỏng khởi động, mà còn ghi sai khoá và sai định dạng nên không nóng được cho đường đọc thật. Chuyển sang chạy nền sau khi sẵn sàng qua CacheManager.put như bản sửa."
- Khen phần làm tốt (đã nghĩ tới negative cache và warm-up, tách DTO khỏi entity) và đề nghị pair 30 phút về cơ chế khoá thật của Spring Cache trước khi sửa tiếp.

> Senior tip: Mình soi mọi PR cache theo bốn câu hỏi: tên cache có va chạm với service khác dùng chung Redis không, khoá xoá có khớp khoá thật (gồm cả tiền tố) không, mọi đường ghi có đường xoá tương ứng không, và giá trị cache có vừa với trần bộ nhớ dùng chung không. Thêm một thói quen: warm-up chỉ đáng tin khi đo được cache hit ngay sau đó — nạp xong 42.000 dòng mà hit rate vẫn bằng 0 thì đó là nạp vào khoá không ai đọc, một lỗi rất hay gặp khi tự ghi Redis bằng tay thay vì đi qua CacheManager.`,
  rubric: [
    'Chỉ ra ba service dùng chung tên cache "product" trên cùng Redis database 0 nên đọc nhầm dữ liệu và DTO của nhau, đề xuất tách namespace theo service kèm phiên bản dữ liệu',
    'Chỉ ra redis.delete với khoá thiếu tiền tố "product::" nên lặng lẽ không xoá được entry nào, đề xuất xoá qua CacheManager.evict đúng biểu thức khoá SpEL',
    'Chỉ ra updateStatus (và đổi tên) không xoá cache nên sản phẩm đã ngừng kinh doanh vẫn hiện mua được từ bản sao cũ, đề xuất mọi đường ghi đều evict',
    'Chỉ ra negative cache dùng chung TTL 30 phút khiến sản phẩm vừa tạo vẫn báo 404 lâu, đề xuất TTL ngắn riêng khoảng 60 giây cho mục không tồn tại',
    'Chỉ ra warm-up @PostConstruct chặn khởi động tới khi nạp xong 84.000 entry và lỗi ghi làm hỏng khởi động, đồng thời ghi sai khoá, sai định dạng, TTL lệch nên không làm nóng được đường đọc thật, đề xuất chạy nền sau khi sẵn sàng qua CacheManager',
    'Chỉ ra entry chứa HTML mô tả và ảnh base64 khoảng 150 KB khiến tổng cache khoảng 12,6 GB (42.000 sản phẩm × 2 locale × ~150 KB) vượt trần 2 GB của Redis dùng chung và gây đuổi khoá hàng loạt, đề xuất DTO gọn không chứa dữ liệu nặng',
    'Đề xuất test tích hợp với Redis dùng chung thật: hai service không đọc nhầm nhau, xoá cache có hiệu lực thật ở cả hai locale, negative cache hết hạn nhanh, warm-up không chặn khởi động mà vẫn hit, chuẩn hoá các dạng locale về một khoá',
  ],
  tags: ['code-review', 'redis', 'spring-cache', 'cache-name', 'namespace', 'key-prefix', 'cache-eviction', 'negative-caching', 'warm-up', 'ttl', 'maxmemory', 'eviction', 'dto', 'pull-request'],
},
{
  id: 'lab-review-013',
  category: 'review',
  title: 'PR "Job đối soát cuối ngày: chạy tay, bỏ sót ngày và dữ liệu đến muộn"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Finance** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod sau load balancer). Mỗi đêm lúc 1:00 theo giờ Asia/Ho_Chi_Minh, hệ thống đối soát số dư cuối ngày của từng ví với sổ cái giao dịch của ngày hôm trước: khớp thì thôi, lệch thì tạo bút toán điều chỉnh cho kế toán xử lý trước khi khoá sổ lúc 8:00 sáng. Dữ liệu đầu vào gồm hai nguồn: số dư ví chốt cuối ngày trong PostgreSQL, và sổ cái được nạp từ file đối tác bởi một job nhập dữ liệu chạy từ 0:30 đến khoảng 1:20; riêng đối tác ngân hàng còn gửi bổ sung một số giao dịch muộn vào khoảng 3:00 sáng hôm sau. Một dev mid mở PR "hoàn thiện job đối soát": đã có khoá phân tán ShedLock, chia batch theo con trỏ id, so sánh tiền bằng compareTo và Clock theo Asia/Ho_Chi_Minh, đồng thời thêm endpoint chạy tay để vận hành đối soát lại khi cần. CI xanh (unit test pass với dữ liệu mẫu nhỏ, một pod). Tech lead nhờ bạn review trước khi merge vào đợt release tối nay — khung triển khai tối nay là 0:55 đến 1:10, tức đúng giờ job bắn.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phỏng vấn phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (tạo bút toán điều chỉnh sai tiền từ dữ liệu chưa về đủ, một ngày bị bỏ sót lặng lẽ, ai cũng chạy tay được đối soát) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7419.md', lang: 'text', content: `PR #7419  feat(finance): hoan thien job doi soat cuoi ngay + endpoint chay tay
Author: hieu.pham   Reviewers: ban, lead.lan   Base: release/2026.12

## What
- ReconciliationJob.runDaily(): @Scheduled 01:00 Asia/Ho_Chi_Minh, @SchedulerLock PT1H, doi soat ngay hom qua
- Chia batch 5.000 dong theo con tro id (bean BatchService co @Transactional rieng), so sanh tien bang compareTo()
- Moc thoi gian lay tu Clock ZoneId Asia/Ho_Chi_Minh; ghi ReconciliationRun DONE/FAILED kem so dong khop/lech
- Them POST /internal/reconciliation/run?date=yyyy-MM-dd de van hanh doi soat lai mot ngay bat ky

## Why
- Ke toan can ket qua doi soat truoc 08:00 de khoa so; bang ledger_entries co ~2.000.000 dong.
- Job nhap file doi tac chay 00:30 -> khoang 01:20; doi tac ngan hang gui bo sung giao dich muon luc ~03:00.
- Release toi nay trien khai 00:55 - 01:10 (restart ca 3 pod dung vao khung gio job ban).

## Notes
- CI xanh: unit test voi 200 dong mau, mock repository va mail/adjustment service.
- Test tay staging 1 pod luc 10:00 sang (file doi tac da ve du): so lieu khop, chay tay dung.
- Chua test luc dang deploy/restart pod; chua test khi file doi tac ve cham; chua test goi endpoint chay tay.`,
    },
    { name: 'ReconciliationJob.java', lang: 'java', content: `@Component
@RequiredArgsConstructor
public class ReconciliationJob {

    private final BatchService batches;                  // bean khac, transaction theo batch
    private final SettlementImportRepository imports;    // trang thai job nhap file doi tac
    private final ReconciliationRunRepository runs;
    private final Clock clock;                           // ZoneId Asia/Ho_Chi_Minh

    @Scheduled(cron = "0 0 1 * * *", zone = "Asia/Ho_Chi_Minh")          // line 13
    @SchedulerLock(name = "dailyReconciliation", lockAtMostFor = "PT1H", lockAtLeastFor = "PT5M")  // line 14
    public void runDaily() {                                             // line 15
        LocalDate date = LocalDate.now(clock).minusDays(1);              // line 16: chi doi soat ngay hom qua
        runForDate(date);                                                // line 17
    }

    public void runForDate(LocalDate date) {                             // line 20: dung chung cho ca chay tay
        boolean importReady = imports.isFinished(date);                  // line 21
        log.info("bat dau doi soat {} importReady={}", date, importReady);  // line 22
        // import chua xong thi van doi soat phan da co (theo ghi chu PR) // line 23
        long lastId = 0;
        int matched = 0, mismatched = 0;
        try {
            while (true) {
                var batch = batches.processBatch(date, lastId, 5000);    // line 27
                if (batch.processed() == 0) break;
                matched += batch.matched(); mismatched += batch.mismatched();
                lastId = batch.lastId();                                 // line 30: con tro chi tien khi batch thanh cong
            }
            runs.save(ReconciliationRun.done(date, matched, mismatched));  // line 32
            log.info("DONE {} matched={} mismatched={}", date, matched, mismatched);  // line 33
        } catch (RuntimeException ex) {
            log.error("doi soat loi ngay {}", date, ex);                 // line 35
            runs.save(ReconciliationRun.failed(date, ex.getMessage()));
            throw ex;
        }
    }
    // khong co kiem tra luc khoi dong de chay bu ngay bi bo sot         // line 40
}

// Endpoint chay tay cho van hanh (duoi day cung file PR):               // line 43
@RestController                                                          // line 44
class ReconciliationController {                                         // line 45
    private final ReconciliationJob job;

    @PostMapping("/internal/reconciliation/run")                         // line 49
    public String runManually(@RequestParam String date) {               // line 50
        job.runForDate(LocalDate.parse(date));                           // line 51: goi thang core logic, bo qua @SchedulerLock
        return "OK";                                                     // line 52
    }
    // khong co @PreAuthorize; SecurityConfig hien permitAll cho /internal/**  // line 54
}` },
    { name: 'ReconciliationService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class BatchService {

    private final WalletBalanceRepository balances;
    private final LedgerEntryRepository ledgerEntries;
    private final LedgerSumRepository ledgerSums;         // cau truy van SQL SUM(amount)
    private final AdjustmentRepository adjustments;
    private final QuarantineRepository quarantined;       // bang cach ly dong loi (da co san)

    @Transactional                                 // line 12: transaction rieng cho tung batch 5.000 dong
    public BatchResult processBatch(LocalDate date, long lastId, int size) {   // line 13
        var wallets = balances.findByDateAfterId(date, lastId, size);          // line 15: nguon 1 - so du cuoi ngay
        int matched = 0, mismatched = 0;
        long consumed = lastId;
        for (WalletBalance w : wallets) {                                        // line 18
            consumed = w.getId();
            for (LedgerEntry e : ledgerEntries.findByWalletIdAndDate(w.getWalletId(), date)) {  // line 20: nguon 2, truy van rieng tung vi
                if (e.getAmount() == null) {                                     // line 21: dong legacy nhap thieu cot tien
                    throw new IllegalArgumentException("ledger amount null entry=" + e.getId());  // line 22
                }
            }
            BigDecimal expected = ledgerSums.sumAmount(w.getWalletId(), date);   // line 24: SUM(amount) trong SQL
            if (w.getAmount().compareTo(expected) != 0) {                        // line 25: expected co the la null
                adjustments.save(Adjustment.open(w.getWalletId(), date, expected, w.getAmount()));  // line 26
                mismatched++;
            } else {
                matched++;
            }
        }
        return new BatchResult(wallets.size(), matched, mismatched, consumed);   // line 32
    }
}

// LedgerSumRepository:                                                    // line 35
//   @Query("select sum(e.amount) from LedgerEntry e
//           where e.walletId = :walletId and e.entryDate = :date")         // line 37
//   BigDecimal sumAmount(...);   // khong co dong nao khop -> SQL tra NULL` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  datasource:
    url: jdbc:postgresql://postgres:5432/wallet
    username: wallet_user
    password: \${DB_PASSWORD}             # line 6
    hikari:
      maximum-pool-size: 20               # line 8
  task:
    scheduling:
      pool:
        size: 2                           # line 12

# Ghi chu PR:
# - SecurityConfig dang permitAll cho /internal/** (de actuator di qua)   # line 16
# - Job nhap file doi tac: cron 00:30, thuong ket thuc ~01:20, ghi trang thai vao settlement_imports
# - Giao dich bo sung cua doi tac ngan hang co the ve luc ~03:00 hom sau
# - Khung deploy release toi nay: 00:55 - 01:10 (restart pod dung gio 01:00 job ban)  # line 20` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại job đối soát cho đúng (chạy tay phải có phân quyền và đi qua cùng một khoá, không đối soát khi dữ liệu nguồn chưa về đủ và đọc hai nguồn trong cùng một ảnh chụp nhất quán, bắt kịp ngày bị bỏ sót lúc khởi động, quét lại giao dịch đến muộn mà không tạo bút toán trùng, cách ly dòng lỗi) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro tiền: bút toán điều chỉnh được tạo từ dữ liệu chưa về đủ hay chưa → một ngày đối soát bị bỏ sót mà không ai biết → ai cũng kích hoạt được việc tạo bút toán. Nhìn dòng 21–23 của job: biến importReady được dùng để làm gì ngoài log? Số dư ở dòng 15 và sổ cái ở dòng 20–24 được đọc bằng mấy truy vấn, cách nhau bao lâu, trong lúc job nhập file đối tác còn đang chạy từ 0:30 đến 1:20 không?',
    'Đếm các đường vào: @Scheduled ở dòng 13–17 có @SchedulerLock, còn endpoint ở dòng 49–52 gọi thẳng runForDate() — khoá phân tán có ôm đường này không, và ai được gọi endpoint này khi SecurityConfig permitAll cho /internal/**? Nếu cả 3 pod đều đang restart và không pod nào sống lúc 1:00 trong khung deploy 0:55–1:10, lượt bắn đó đi đâu và có cơ chế nào chạy bù khi pod lên lại không?',
    'Xem con trỏ batch ở dòng 30 của job và vòng lặp ở BatchService: một dòng legacy amount null ở dòng 21–22 làm transaction của cả batch 5.000 dòng quay lại thế nào, và lượt chạy sau có tiến lên được không? Còn ví không có giao dịch nào trong ngày thì SUM ở dòng 24 trả về gì, và compareTo ở dòng 25 sẽ ra sao? Giao dịch đối tác gửi bổ sung lúc 3:00 cho ngày hôm qua thì lượt chạy hôm sau có bao giờ nhìn lại ngày hôm qua lần nữa không?',
  ],
  answer: `**Tóm tắt:** PR này đã xử lý các lỗi cơ bản của job đối soát (khoá phân tán, chia batch, compareTo, múi giờ) nhưng còn 4 blocker ở lớp sâu hơn: endpoint chạy tay không có phân quyền và bỏ qua luôn khoá phân tán nên bất kỳ ai chạm tới cổng nội bộ cũng tạo được bút toán điều chỉnh, job vẫn đối soát trên dữ liệu nhập chưa xong với hai nguồn đọc ở hai thời điểm khác nhau nên sinh bút toán lệch giả hàng loạt, và khung deploy khiến cả 3 pod không sẵn sàng đúng lúc 1:00 làm mất lượt chạy hôm đó mà không có cơ chế chạy bù. Thêm các major: giao dịch đến muộn lúc 3:00 không bao giờ được quét lại, một dòng legacy lỗi khoá cứng cả batch và kẹt tiến trình, và ví không có giao dịch khiến SUM trả NULL làm compareTo ném NullPointerException, rollback cả batch. Không approve; đề xuất bản sửa lấy cổng dữ liệu, ảnh chụp nhất quán và chạy bù làm trung tâm.

### Giải thích thuật ngữ cho người mới

- **@Scheduled và lượt bắn bị bỏ sót (missed trigger)**: Spring chỉ bắn lượt chạy đúng lúc bộ đếm giờ chạm mốc; nếu tiến trình đang tắt máy lúc 1:00 (deploy, restart, pod bị thu hồi) thì lượt bắn đó biến mất, Spring không lưu lại để chạy bù. Job định kỳ tin cậy vì vậy cần một bước kiểm tra lúc khởi động: ngày hôm qua đã có bản ghi DONE chưa, nếu chưa thì chạy bù ngay khi lên.
- **Endpoint chạy tay** (manual trigger) là một đường HTTP để con người kích hoạt job theo yêu cầu vận hành, ví dụ đối soát lại một ngày sau sự cố. Nó là một cửa vào hệ thống thật sự: thiếu phân quyền thì đó là cửa mở cho bất kỳ ai chạm tới được mạng nội bộ, và nó phải đi qua cùng các cơ chế bảo vệ như đường tự động.
- **Khoá phân tán ShedLock** chỉ bảo vệ đúng phần việc nó ôm: annotation đặt trên method @Scheduled thì chỉ lượt tự động được ôm; một lời gọi thẳng vào hàm lõi từ controller không đi qua annotation đó nên không có khoá nào cả.
- **Ảnh chụp nhất quán (consistent snapshot)** là bức ảnh chụp toàn bộ dữ liệu tại một thời điểm duy nhất để so sánh. Đọc số dư lúc 1:05 rồi đọc sổ cái lúc 1:25 trong lúc dữ liệu vẫn đang được nạp vào là chụp hai mảnh của hai thời điểm khác nhau, ghép lại sẽ lệch giả. Một câu SQL JOIN duy nhất trong PostgreSQL đọc trên một snapshot của chính câu lệnh đó, nên hai phía của phép đối soát luôn thuộc về cùng một thời điểm.
- **Dữ liệu đến muộn (late-arriving data)** là giao dịch thuộc ngày hôm qua nhưng đến hệ thống sau khi job đã chạy xong, ví dụ đối tác ngân hàng gửi bổ sung lúc 3:00. Job chỉ nhìn ngày hôm qua một lần duy nhất lúc 1:00 thì các giao dịch này không bao giờ được đối soát; cần quét lại cửa sổ vài ngày gần đây trong mỗi lượt chạy và dựa vào khoá duy nhất của bút toán để không tạo trùng.
- **Dòng độc (poison row)** là một dòng dữ liệu hỏng khiến mọi lần xử lý đều chết đúng chỗ đó. Nếu cả batch dùng chung một transaction và con trỏ chỉ tiến lên khi batch thành công, dòng độc làm batch quay lại mãi mãi: job không tiến thêm được một dòng nào qua đêm này qua đêm khác.
- **Cách ly (quarantine) và bảng chết (dead-letter)** là đưa dòng hỏng ra một nơi riêng để xử lý tay sau, thay vì để nó chặn đường của toàn bộ dữ liệu lành phía sau.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ReconciliationController 49–54, application.yml 16 | Endpoint chạy tay không có phân quyền nào, trong khi SecurityConfig đang permitAll cho toàn bộ /internal/** | Bất kỳ ai chạm tới được cổng nội bộ (kể cả một service khác bị chiếm quyền) đều kích hoạt được việc tạo bút toán điều chỉnh sai lệch sổ sách tuỳ ý với tham số ngày tự chọn — đây là quyền tạo tiền trên sổ, không thể để mở |
| Blocker | ReconciliationJob 13–17, Controller 51 | @SchedulerLock chỉ đặt trên method chạy theo lịch; endpoint gọi thẳng runForDate() nên bỏ qua khoá: chạy tay song song với lượt tự động, hoặc hai người cùng bấm chạy tay, đều không ai chặn ai | Hai lượt chạy cùng một ngày tạo bút toán điều chỉnh trùng cho cùng các ví lệch; số dư bị sửa hai lần cho một sai lệch — sai tiền trực tiếp dù đường tự động đã khóa đúng |
| Blocker | ReconciliationJob 21–23, BatchService 15, 20–24 | Job chỉ log biến importReady rồi vẫn đối soát khi file đối tác chưa nhập xong (thường tới 1:20), đồng thời đọc số dư và sổ cái bằng các truy vấn riêng rải rác trong lúc dữ liệu vẫn đang được nạp vào | Giao dịch về sau 1:00 bị tính là lệch trước khi kịp vào sổ: hàng loạt bút toán lệch giả mỗi đêm, kế toán phải gỡ tay, và đến khi đối chiếu thật thì không còn phân biệt được lệch nào là thật; sai tiền và mất niềm tin vào toàn bộ báo cáo đối soát |
| Blocker | ReconciliationJob 13, 40; PR-7419 khung deploy | Không có kiểm tra chạy bù lúc khởi động: cả 3 pod đều không sẵn sàng lúc 1:00 trong khung deploy 0:55–1:10 thì lượt chạy hôm đó mất vĩnh viễn (một pod restart lẻ không đủ làm mất lượt vì các pod còn lại vẫn bắn @Scheduled và tranh khoá) | Ngày hôm đó không có bản ghi DONE cũng không có FAILED, kế toán khoá sổ lúc 8:00 tưởng đã đối soát xong trong khi toàn bộ sai lệch của ngày hôm trước nằm im cho đến kỳ kiểm toán sau — bỏ sót lặng lẽ là lỗi nghiêm trọng nhất của job tài chính |
| Major | ReconciliationJob 16 | Mỗi lượt chỉ đối soát đúng ngày hôm qua một lần; giao dịch bổ sung của đối tác ngân hàng về lúc 3:00 cho ngày hôm qua không bao giờ được nhìn lại | Sai lệch thật phát sinh từ giao dịch đến muộn tồn tại vô thời hạn, không bút toán nào được tạo, số dư ví và sổ cái lệch nhau sang các ngày sau mà nguyên nhân bị che khuất |
| Major | BatchService 18–22, Job 27–30 | Một dòng legacy thiếu cột tiền (amount null) ném exception làm rollback transaction của cả batch 5.000 dòng; con trỏ chỉ tiến khi batch thành công | Job kẹt cứng tại đúng batch đó qua mọi đêm chạy lại, toàn bộ phần còn lại của sổ cái không được đối soát, mà lỗi chỉ lặp lại y nguyên mỗi lần chạy tay — một dòng hỏng chặn cả hệ thống |
| Major | BatchService 24–26 | SUM(amount) trong SQL trả NULL cho ví không có giao dịch nào trong ngày, code truyền thẳng xuống phép compareTo nên ném NullPointerException và rollback cả batch, chứ không tạo được bút toán | Ví không có giao dịch trong ngày làm cả batch rollback vì NullPointerException, các ví lành phía sau cũng không được đối soát trong lượt đó |
| Minor | Controller 50–52, BatchService 20 | Endpoint nhận ngày tự do không kiểm tra ngày tương lai hay ngày hôm nay còn đang dở, và vòng lặp truy vấn sổ cái riêng cho từng ví trong batch | Chạy tay với ngày hôm nay lúc 9:00 sáng tạo bút toán từ dữ liệu chưa chốt; còn truy vấn theo từng ví (thêm khoảng 5.000 lượt đi về mỗi batch) làm lượt chạy dài ra và khoảng cách thời gian giữa hai nguồn đọc càng giãn, khuếch đại vấn đề ảnh chụp ở trên |

### Bản sửa đề xuất

~~~java
@Component @RequiredArgsConstructor
public class ReconciliationJob {
    private final ReconciliationQueries queries;   // mot cau SQL JOIN duy nhat cho phep doi soat
    private final AdjustmentRepository adjustments;
    private final SettlementImportRepository imports;
    private final ReconciliationRunRepository runs;
    private final Clock clock;                     // Asia/Ho_Chi_Minh

    @Scheduled(cron = "0 0 2 * * *", zone = "Asia/Ho_Chi_Minh")
    @SchedulerLock(name = "dailyReconciliation", lockAtMostFor = "PT1H", lockAtLeastFor = "PT5M")
    public void runDaily() { runLocked(LocalDate.now(clock).minusDays(1)); }

    @PreAuthorize("hasRole('FINANCE_ADMIN')")
    @SchedulerLock(name = "dailyReconciliation", lockAtMostFor = "PT1H", lockAtLeastFor = "PT5M")
    public void runManually(LocalDate date) {      // ca duong chay tay deu qua cung mot khoa
        if (!date.isBefore(LocalDate.now(clock))) throw new IllegalArgumentException("date must be in the past");
        runLocked(date);
    }
    @EventListener(ApplicationReadyEvent.class) @Async("catchUpExecutor")
    @SchedulerLock(name = "dailyReconciliation", lockAtMostFor = "PT1H", lockAtLeastFor = "PT5M")
    public void catchUpMissedRuns() {              // pod vua len: chay bu ngay thieu (missed trigger), van qua cung mot khoa
        LocalDate yesterday = LocalDate.now(clock).minusDays(1);
        if (!runs.existsDone(yesterday)) runLocked(yesterday);
    }
    void runLocked(LocalDate date) {
        if (!imports.isFinished(date)) {            // cong du lieu: chua ve du thi dung, khong doi soat phan do dang
            throw new IllegalStateException("settlement import not finished for " + date);
        }
        var mismatches = queries.findMismatches(date.minusDays(1), date);  // quet ca ngay truoc do, du lieu muon ve 03:00 cung duoc bat
        mismatches.forEach(m -> adjustments.upsert(m.toAdjustment()));  // unique(entry_date, wallet_id): khong trung, nhung cap nhat so tien khi du lieu muon lam doi lech
        runs.save(ReconciliationRun.done(date, mismatches));
    }
}
~~~

- **Đưa endpoint vào sau phân quyền và cùng một khoá**: chạy tay chỉ dành cho vai trò FINANCE_ADMIN bằng @PreAuthorize, bỏ permitAll khỏi /internal/** (chỉ mở đúng các endpoint quản trị cần thiết với kiểm tra riêng), và đặt @SchedulerLock trực tiếp trên method chạy tay để mọi đường vào đều qua một khoá duy nhất. Validate ngày phải ở quá khứ so với Clock nghiệp vụ; ngày hôm nay chưa chốt và ngày tương lai bị từ chối ngay từ biên API.
- **Cổng dữ liệu ở đầu lượt chạy**: nếu job nhập file đối tác chưa kết thúc cho ngày đối soát (trạng thái trong settlement_imports), lượt chạy dừng lại với lỗi rõ ràng để hệ thống cảnh báo và chạy lại sau, thay vì đối soát trên dữ liệu dở dang. Lịch đối soát phải đặt sau khi job nhập file đối tác thường kết thúc (~01:20), ví dụ 02:00 và vẫn trước hạn khoá sổ 08:00; đặt cổng mà vẫn bắn lúc 01:00 thì cổng sẽ chặn mọi lượt chạy bình thường mà không có cơ chế thử lại. Đây là ranh giới trách nhiệm giữa hai job: job đối soát chỉ được đọc một thế giới dữ liệu đã đóng băng.
- **Một câu SQL cho một ảnh chụp nhất quán**: thay chuỗi truy vấn riêng lẻ (đọc số dư rồi vòng lặp đọc sổ cái từng ví) bằng một câu JOIN duy nhất tính tổng sổ cái theo ví và so với số dư trong cùng câu lệnh; PostgreSQL đảm bảo toàn bộ câu lệnh đọc trên một snapshot, nên hai phía phép đối soát không thể khác thời điểm. Câu lệnh này cũng xoá luôn lỗi N+1 trong vòng lặp và xử lý ví không có giao dịch bằng COALESCE(SUM(amount), 0) ngay trong SQL.
- **Chạy bù lúc khởi động**: nghe ApplicationReadyEvent, kiểm tra ngày hôm qua đã có bản ghi DONE hay chưa; chưa có thì chạy bù ngay dưới cùng @SchedulerLock (nếu không, cả 3 pod cùng khởi động sẽ cùng chạy bù một ngày và tạo trùng). Việc restart đúng giờ bắn vì vậy chỉ làm chậm đối soát thêm vài phút chứ không làm mất cả một ngày, và bản ghi run trở thành bằng chứng kiểm toán cho mọi ngày.
- **Quét lại cửa sổ giao dịch đến muộn**: mỗi lượt chạy đối soát cả ngày hôm qua lẫn ngày trước đó, và việc tạo bút toán dùng insert-or-update (upsert) với unique(entry_date, wallet_id) ở tầng cơ sở dữ liệu; giao dịch về lúc 3:00 được phát hiện ở lượt hôm sau, không tạo bút toán trùng cho cùng một ngày-ví mà còn cập nhật số tiền điều chỉnh nếu dữ liệu đến muộn làm thay đổi độ lệch.
- **Cách ly dòng độc thay vì rollback cả batch**: dòng legacy thiếu cột tiền được ghi vào bảng quarantine kèm lý do và con trỏ vẫn tiến lên, để phần dữ liệu lành phía sau được đối soát trong đêm đó; đội dữ liệu xử lý các dòng cách ly vào ca sau thay vì toàn hệ thống kẹt cứng. Thêm cảnh báo khi số dòng cách ly vượt ngưỡng và khi số bút toán lệch của một lượt vượt ngưỡng bất thường, để kế toán không phải tự phát hiện sự cố từ báo cáo cuối tháng.

### Test cần thêm trước khi approve

- **Test chạy bù khi khởi động**: giả lập pod tắt đúng giờ bắn rồi bật lại lúc 1:30 (sau khi import đối tác kết thúc ~1:20) với ngày hôm qua chưa có bản ghi DONE; assert lượt chạy bù được kích hoạt khi khởi động và chỉ chạy một lần cho ngày đó.
- **Test cổng dữ liệu chưa sẵn sàng**: đặt trạng thái nhập file đối tác là chưa xong và kích hoạt job; assert không bút toán điều chỉnh nào được tạo và bản ghi run ở trạng thái FAILED kèm lý do, thay vì DONE trên dữ liệu dở.
- **Test giao dịch đến muộn**: chạy job ở lượt bắn đầu tiên cho ngày hôm qua, sau đó chèn giao dịch thuộc hôm qua (mô phỏng đối tác gửi 3:00), chạy lượt hôm sau; assert sai lệch mới được phát hiện và tạo đúng một bút toán, còn các ví đã khớp từ trước không bị tạo trùng.
- **Test endpoint chạy tay**: gọi endpoint khi chưa đăng nhập (401), với tài khoản không có vai trò tài chính (403), và chạy tay song song với lượt tự động dùng chung PostgreSQL; assert chỉ một lượt thực sự chạy và số bút toán được tạo đúng một lần cho mỗi ví lệch.
- **Test ngày không hợp lệ**: chạy tay với ngày hôm nay và ngày tương lai; assert bị từ chối 400 trước khi chạm vào dữ liệu.
- **Test dòng độc**: chèn một dòng sổ cái amount null ở giữa batch 5.000 dòng; assert dòng đó vào bảng cách ly, 4.999 dòng còn lại vẫn được đối soát và con trỏ tiến qua batch trong cùng lượt chạy.
- **Test ví không có giao dịch**: một ví mở mới với số dư đầu kỳ và không phát sinh trong ngày; assert được tính là khớp (SUM được coi là 0) chứ không tạo bút toán giả.

### Cách viết comment review

- Blocker: "Endpoint /internal/reconciliation/run không có phân quyền trong khi SecurityConfig permitAll cho /internal/**: ai chạm tới được cổng này cũng tạo được bút toán điều chỉnh. Đề xuất @PreAuthorize FINANCE_ADMIN và thu hẹp permitAll như bản sửa."
- Blocker: "@SchedulerLock chỉ ôm method chạy theo lịch, còn endpoint gọi thẳng runForDate() nên hai đường chạy song song tạo bút toán trùng. Đặt khoá trực tiếp trên method chạy tay như bản sửa để mọi đường vào qua cùng một khoá."
- Blocker: "importReady chỉ được log rồi vẫn đối soát, trong khi file đối tác thường tới 1:20 mới xong và hai nguồn được đọc bằng truy vấn riêng rải rác: đây là công thức của bút toán lệch giả hàng loạt. Thêm cổng dữ liệu ở đầu lượt và đối soát bằng một câu JOIN duy nhất trên một snapshot."
- Blocker: "Cả 3 pod đều không chạy đúng 1:00 trong khung deploy tối nay thì lượt bắn mất vĩnh viễn, không có bản ghi nào cho biết ngày đó bị bỏ sót. Thêm kiểm tra chạy bù lúc khởi động (ApplicationReadyEvent) như bản sửa."
- Major: "Một dòng legacy amount null làm rollback cả batch và con trỏ không tiến nên job kẹt cứng qua các đêm. Cách ly dòng hỏng vào bảng quarantine và cho con trỏ đi tiếp."
- Khen phần làm tốt (đã có ShedLock cho đường tự động, chia batch theo con trỏ id, compareTo và Clock đúng chuẩn) và đề nghị pair về ranh giới giữa đường tự động và đường chạy tay trước khi sửa tiếp.

> Senior tip: Khi review job tài chính, mình kiểm tra bốn câu hỏi: dữ liệu nguồn đã đóng băng chưa (cổng dữ liệu), hai phía của phép đối soát có cùng một thời điểm không (một câu SQL, một snapshot), lượt chạy bị mất có được chạy bù và để lại bằng chứng không, và mọi đường vào — kể cả nút chạy tay của vận hành — có qua cùng một khoá và cùng một cánh cửa phân quyền không. Một dấu hiệu kinh điển của job sắp sự cố: chạy tay lúc 10:00 sáng với dữ liệu đã về đủ thì đúng rực rỡ, còn chạy thật lúc 1:00 đêm với file đối tác chưa về, pod vừa restart và một dòng legacy hỏng thì lệch giả, sót ngày và kẹt batch cùng lúc.`,
  rubric: [
    'Chỉ ra endpoint chạy tay không có phân quyền trong khi /internal/** đang permitAll nên bất kỳ ai chạm tới được cũng kích hoạt tạo bút toán điều chỉnh, đề xuất @PreAuthorize vai trò tài chính và thu hẹp permitAll',
    'Chỉ ra @SchedulerLock chỉ ôm đường chạy theo lịch còn endpoint gọi thẳng hàm lõi nên bỏ qua khoá và tạo bút toán trùng khi hai đường chạy song song, đề xuất đặt khoá trên method chạy tay',
    'Chỉ ra job bỏ qua trạng thái nhập file đối tác chưa xong và đọc hai nguồn bằng truy vấn riêng rải rác nên tạo bút toán lệch giả, đề xuất cổng dữ liệu ở đầu lượt và một câu SQL JOIN trên một snapshot nhất quán',
    'Chỉ ra không có chạy bù khi khởi động nên cả cụm không có pod nào chạy đúng giờ bắn làm mất lượt chạy cả ngày mà không để lại dấu vết, đề xuất kiểm tra ngày thiếu lúc ApplicationReadyEvent dưới cùng khoá phân tán',
    'Chỉ ra giao dịch đối tác đến muộn lúc 3:00 cho ngày hôm qua không bao giờ được quét lại, đề xuất quét cửa sổ hai ngày kèm khoá duy nhất chống trùng bút toán',
    'Chỉ ra dòng legacy amount null làm rollback cả batch và kẹt con trỏ qua nhiều đêm, cùng SUM null cho ví không có giao dịch làm compareTo ném NullPointerException rollback cả batch, đề xuất cách ly dòng hỏng vào quarantine và COALESCE trong SQL',
    'Đề xuất test: restart đúng giờ bắn được chạy bù một lần, import chưa xong thì không tạo bút toán, giao dịch đến muộn được phát hiện ở lượt sau không trùng, endpoint bị chặn khi thiếu quyền và bị chặn khi chạy song song, dòng độc bị cách ly mà batch vẫn tiến',
  ],
  tags: ['code-review', 'scheduled', 'shedlock', 'lock-scope', 'manual-trigger', 'authorization', 'data-readiness', 'snapshot', 'missed-trigger', 'catch-up', 'late-arriving-data', 'poison-row', 'quarantine', 'pull-request'],
},
{
  id: 'lab-review-014',
  category: 'review',
  title: 'PR "Consumer Kafka xử lý sự kiện thanh toán": review trước khi merge',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Payments** (Spring Boot 3.3, Java 21, Kafka 3.7, PostgreSQL 15). Một đồng nghiệp mở PR #1042 thêm consumer đọc topic {{payment.events.v1}}: mỗi sự kiện thanh toán thành công phải được ghi vào sổ cái nội bộ (ledger, trạng thái PENDING), gọi dịch vụ gian lận (fraud service) để chuyển thành APPROVED/REJECTED và gửi biên lai cho khách. Yêu cầu nghiệp vụ: **không được mất sự kiện thanh toán, không được ghi trùng một sự kiện hai lần**, sự kiện lỗi không được làm tắc cả dòng xử lý. Tải đỉnh khoảng 120 sự kiện/giây trên 24 partition; fraud service có p99 khoảng 2 giây.

Trước khi đọc code, nắm bốn thuật ngữ rồi mới review:

- **Kafka** giống một bưu cục có nhiều ngăn xếp hàng: producer (bên gửi) bỏ thư (message/event, ở đây là một sự kiện thanh toán) vào một **topic** (chủ đề) có nhiều **partition** (nhiều hàng đợi song song, mỗi hàng đọc tuần tự). Consumer (bên đọc) thuộc một **consumer group** (nhóm người cùng chia việc đọc các partition).
- **Offset** là số thứ tự của thư trong một partition, như số trang đã đọc trong một cuốn sổ. Khi consumer báo đã xử lý xong tới offset nào thì Kafka ghi nhận vị trí đó gọi là **commit offset** (đánh dấu đã đọc xong). Nếu chưa commit mà consumer chết hoặc bị thay ra khỏi nhóm, Kafka giao lại các thư chưa commit cho consumer khác — cơ chế này gọi là **redelivery** (giao lại). Vì giao lại có thể xảy ra bất cứ lúc nào, Kafka chỉ đảm bảo gửi **ít nhất một lần (at-least-once)**: một sự kiện có thể bị xử lý hai lần, nhưng không có cơ chế nào hứa xử lý đúng một lần cho các việc ngoài Kafka như ghi database hay gọi REST.
- **max.poll.interval.ms** là thời hạn consumer phải quay lại **poll** (hỏi Kafka lấy thư tiếp) để chứng minh mình còn sống. Nếu mải xử lý mà quá 5 phút mặc định không poll, Kafka tưởng consumer đã chết, **thu hồi partition** và giao cho consumer khác (**rebalance**); các thư chưa commit bị giao lại từ đầu.
- **DLT (dead letter topic)** là ngăn thư chết: nơi chứa các sự kiện xử lý mãi không xong (ví dụ dữ liệu hỏng vĩnh viễn) để người vận hành xem xét và xử lý tay, thay vì sự kiện đó tắc đầu partition hoặc bị nuốt mất âm thầm.

Đọc mô tả PR và ba file code kèm theo rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa. Hãy tự đặt bốn câu hỏi theo thứ tự rủi ro tiền bạc: (1) tắt máy đúng lúc đang xử lý thì mất gì, (2) cùng một sự kiện bị giao lại thì trùng gì, (3) gọi dịch vụ chậm trong vòng đọc thư thì tắc gì, (4) dữ liệu nhạy cảm có bị ghi vào log không.`,
  artifacts: [
    { name: 'PR-1042.md', lang: 'text', content: `PR #1042  feat(payment): consume payment.events.v1 into ledger
Author: dung.le   Reviewers: you, lead.pham   Base: release/2026.12

## What
- PaymentEventConsumer doc topic payment.events.v1 (24 partition, key = walletId)
- Moi event: goi FraudClient.check (REST), ghi LedgerEntry trang thai PENDING qua PaymentLedgerService, gui bien lai
- Workers = Executors.newCachedThreadPool() khai bao o bean cau hinh
- Unit test PaymentEventConsumerTest (Mockito): mock fraud + ledger, cover happy path va fraud timeout

## Why
Dich vu so cai moi can nhan su kien thanh toan that de doi soat cuoi ngay.
Tai dinh du kien ~120 event/s. SLA noi bo: consume lag p95 < 10 s.

## Notes tu tac gia
- Fraud service p99 ~2 s, dung RestClient mac dinh
- Da test tren staging: gui 200 event mau, ledger nhan du, log dep
- enable-auto-commit de mac dinh true cho nhe (theo blog huong dan)
- Chua co DLT: "doi co su co that roi tinh tiep"` },
    { name: 'PaymentEventConsumer.java', lang: 'java', content: `import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class PaymentEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventConsumer.class);

    private final PaymentLedgerService ledgerService;   // line 12
    private final FraudClient fraudClient;              // line 13
    private final java.util.concurrent.ExecutorService workers; // line 14, bean dung newCachedThreadPool()

    // constructor omitted: Spring inject 3 bean o tren

    @KafkaListener(topics = "payment.events.v1",
                   groupId = "payment-ledger",
                   containerFactory = "paymentListenerFactory") // lines 18-20
    public void onMessage(ConsumerRecord<String, PaymentEvent> record) { // line 21
        PaymentEvent event = record.value();
        if (event == null || event.eventId() == null) {       // line 23
            log.warn("event khong hop le offset={}", record.offset()); // line 24
            return;                                          // offset van bi commit: mat event nay vinh vien
        }
        log.info("payment eventId={} wallet={} card={} amount={}", // line 27
                event.eventId(), event.walletId(), event.cardNumber(), event.amount()); // line 28
        try {
            fraudClient.check(event);                     // line 30: REST dong bo ngay trong listener thread, p99 ~2 giay
            workers.submit(() -> {                        // line 31: ghi so chay ngam o thread khac
                try {
                    ledgerService.record(event);          // line 33: ghi so cai
                    sendReceipt(event);                   // line 34: gui bien lai
                } catch (Exception ex) {                  // line 35
                    log.warn("skip eventId={} loi={}", event.eventId(), ex.getMessage()); // line 36
                }                                         // khong DLT, khong retry: viec coi nhu xong
            });                                           // line 38
        } catch (Exception ex) {                          // line 39: loi o buoc fraud cung bi nuot o day
            log.warn("skip fraud eventId={} loi={}", event.eventId(), ex.getMessage()); // line 40
        }                                                 // listener return, viec ghi so co the chua xong
    }

    private void sendReceipt(PaymentEvent event) {
        // goi ReceiptClient (SMS/email): ngoai pham vi PR nay
    }
}

record PaymentEvent(String eventId, String walletId, String cardNumber,
                   java.math.BigDecimal amount, String currency) {}` },
    { name: 'PaymentLedgerService.java', lang: 'java', content: `import java.math.BigDecimal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentLedgerService {

    private final LedgerEntryRepository ledgerRepository; // line 8

    // constructor omitted

    @Transactional // line 12
    public void record(PaymentEvent event) { // line 13
        if (event.amount() == null || event.amount().compareTo(BigDecimal.ZERO) <= 0) { // line 14
            throw new IllegalArgumentException("amount phai lon hon 0"); // line 15
        }
        LedgerEntry entry = new LedgerEntry( // line 17
                event.eventId(),
                event.walletId(),
                event.amount(),
                event.currency());
        ledgerRepository.save(entry); // line 22: insert thang, chua khử trùng theo eventId
    } // TX commit o day, offset Kafka chua commit: crash giua hai diem nay -> redeliver -> insert lan 2

    static class LedgerEntry { // line 25
        private Long id;
        private String eventId; // chua co unique constraint (event_id) o DB
        private String walletId;
        private BigDecimal amount;
        private String currency;
        private String status; // PENDING, sau do fraud cap nhat APPROVED/REJECTED

        LedgerEntry(String eventId, String walletId, BigDecimal amount, String currency) {
            this.eventId = eventId;
            this.walletId = walletId;
            this.amount = amount;
            this.currency = currency;
            this.status = "PENDING";
        }

        // getters/setters omitted
    }
}` },
    { name: 'application-payment-kafka.yaml', lang: 'yaml', content: `spring:
  kafka:
    bootstrap-servers: kafka-1.internal:9092,kafka-2.internal:9092
    consumer:
      group-id: payment-ledger
      auto-offset-reset: earliest
      enable-auto-commit: true        # line 7
      auto-commit-interval-ms: 5000   # line 8
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      properties:
        max.poll.records: 500          # line 12
        max.poll.interval.ms: 300000   # line 13: 5 phut
        heartbeat.interval.ms: 3000    # line 14
        session.timeout.ms: 45000      # line 15
        spring.json.trusted.packages: com.example.payment # line 16
payment:
  fraud:
    base-url: http://fraud-service:8080
    # chua khai bao connectTimeout/readTimeout cho RestClient # line 20
logging:
  level:
    com.example.payment: INFO` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần xử lý sự kiện cho đúng (commit offset khi nào, chống trùng khi redeliver, lỗi tạm thời và lỗi vĩnh viễn đi đâu, gọi fraud service chậm thì xử lý thế nào) và giải thích từng lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Vẽ dòng thời gian của một sự kiện theo thứ tự: listener nhận thư, gọi fraud đồng bộ ngay trong thread đọc, gửi việc ghi sổ sang thread ngầm rồi mới quay lại đọc tiếp, auto-commit mỗi 5 giây đánh dấu đã đọc. Nếu tắt máy ở từng mốc thì mốc nào mất việc, mốc nào trùng việc?',
    'Tỉnh số học: một lượt poll lấy tối đa 500 thư, mỗi thư gọi REST 2 giây xử lý tuần tự trong container thread thì một lượt hết bao lâu so với hạn 300 giây giữa các lần poll? Kafka sẽ kết luận gì về consumer này?',
    'Đọc phần catch: Exception bị bắt xong đi đâu, offset có tiến không, ai sẽ biết sự kiện thanh toán đó biến mất? Và đọc dòng log info: trường cardNumber là dữ liệu gì, log được lưu bao lâu và ai vào xem được?',
  ],
  answer: `**Tóm tắt:** PR này ở trạng thái hiện tại sẽ **mất sự kiện thanh toán âm thầm khi consumer crash hoặc gặp lỗi, ghi trùng sổ cái khi Kafka giao lại sự kiện, tự bị Kafka thu hồi partition vì xử lý trong vòng poll quá lâu, và ghi nguyên số thẻ vào log**. Bốn điểm đầu (auto-commit trước khi xử lý xong, không khử trùng theo eventId, nuốt Exception không có DLT, log số thẻ) là blocker — không approve. Phần sửa cốt lõi chỉ gồm ba việc: tắt auto-commit và chỉ commit sau khi ghi DB xong, ghi dấu đã xử lý kèm ràng buộc duy nhất theo eventId trong cùng transaction với sổ cái, và đưa lời gọi fraud chậm ra khỏi vòng poll. Không có bản sửa nào trong số này cần thêm hạ tầng mới.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Config 7–8 + Consumer 31–38 | {{enable-auto-commit=true}} mỗi 5 giây tự đánh dấu đã đọc bất kể xử lý xong chưa, trong khi phần ghi sổ được gửi xuống thread pool chạy ngầm (submit) rồi listener return ngay | Crash đúng lúc task ghi sổ còn nằm trong hàng đợi: offset đã commit, việc chưa ghi sổ, Kafka không bao giờ giao lại → **mất vĩnh viễn sự kiện thanh toán** |
| Blocker | Ledger 17–22 | Ghi sổ thẳng bằng {{save()}}, không kiểm tra eventId đã xử lý, cột event_id không có unique constraint | Kafka giao lại (redeliver) sau rebalance hoặc crash giữa lúc commit DB và commit offset: insert lần hai → **một thanh toán thành hai dòng sổ cái**, đối soát lệch tiền |
| Blocker | Consumer 35–40 | {{catch (Exception)}} ở cả bước fraud lẫn bước ghi sổ chỉ log warn rồi cho qua; offset vẫn tiến; không retry, không DLT | Fraud timeout, DB chớp lỗi hay dữ liệu hỏng đều bị **nuốt mất âm thầm**; không ai biết sự kiện nào đã biến mất để xử lý tay |
| Blocker | Consumer 27–28 | Log thẳng {{event.cardNumber()}} (số thẻ đầy đủ) ở mức INFO | Số thẻ (dữ liệu thẻ/PAN, loại dữ liệu cá nhân và tài chính nhạy cảm nhất) nằm trong log trung tâm lưu 30 ngày, nhiều người xem được → rò rỉ, vi phạm quy định xử lý dữ liệu thẻ |
| Major | Config 12–13 + Consumer 30 | Lời gọi fraud REST đồng bộ ngay trong listener thread; một lượt poll lấy tối đa 500 thư và xử lý tuần tự hết khoảng 1.000 giây, vượt xa hạn {{max.poll.interval.ms}} = 300 giây | Consumer bị coi là chết, Kafka **rebalance** liên tục, thư chưa commit bị giao lại cho người khác → trùng lặp ở blocker thứ hai và lag tăng vọt |
| Major | Config 20 + Consumer 31 | RestClient chưa đặt connect/read timeout; không phân biệt lỗi tạm thời (timeout, 503) với lỗi vĩnh viễn (dữ liệu sai định dạng) | Một lời gọi treo làm thread treo theo; lỗi vĩnh viễn nếu retry sẽ tắc đầu partition, lỗi tạm thời nếu bỏ qua thì mất việc |
| Major | Consumer 14 | Executor là {{newCachedThreadPool()}}: không có giới hạn thread và hàng đợi có kiểm soát | Khi fraud chậm hoặc lag dồn, thread phình không giới hạn, bộ nhớ và kết nối DB bị ăn theo, thay vì chịu áp lực ở một điểm nghẽn đo được |
| Minor | Consumer 23–25 | Event thiếu eventId thì log rồi return, offset vẫn commit | Payload hỏng bị mất không dấu vết, không vào DLT để truy vết bên gửi |
| Minor | Consumer 36, 40 | Log cảnh báo thiếu topic, partition, offset gốc; chỉ có message của ngoại lệ | Khó xác định cần replay lại đúng thư nào trong partition nào khi có sự cố |

### Vì sao ba blocker đầu là một chuỗi, không phải ba lỗi rời rạc

Hãy đi theo một sự kiện ở giờ cao điểm. Lượt poll lấy 500 sự kiện về một container thread. Listener nhận từng sự kiện, gọi fraud đồng bộ ngay trong thread đó (mất khoảng 2 giây cho mỗi sự kiện), rồi mới gửi phần ghi sổ xuống thread pool và quay lại xử lý sự kiện tiếp theo. Năm giây một lần, auto-commit đánh dấu các sự kiện đã poll là đã đọc — kể cả những sự kiện mà task ghi sổ còn nằm trong hàng đợi của thread pool chưa kịp chạm tới database. Nếu pod bị Kubernetes khởi động lại đúng lúc này, các sự kiện đó được coi là xong nhưng chưa sự kiện nào được ghi sổ: mất trắng mà không có lỗi nào trong log. Đó là vì **commit offset đi trước xử lý**, nguyên nhân gốc nằm ở cặp cấu hình auto-commit cộng việc ghi sổ chạy ngầm ngoài tầm nhìn của container.

Nếu may mắn không crash, task ghi sổ chạy xong và gửi biên lai. Nhưng riêng phần gọi fraud đồng bộ trong listener đã giữ container thread khoảng 2 giây cho mỗi thư: xử lý 500 thư tuần tự hết gần 1.000 giây trong khi hạn poll là 300 giây: Kafka kết luận consumer chết, thu hồi partition. Consumer khác nhận lại các thư chưa commit và xử lý từ đầu — fraud bị gọi lại, biên lai gửi lại, và vì ledger không có unique theo eventId nên sổ cái có dòng trùng. Đây là bản chất của at-least-once: **Kafka hứa giao lại, nên phía xử lý bắt buộc phải tự chịu được việc bị xử lý hai lần**. Chống trùng ở đây không phải khóa idempotency phía HTTP mà là một bảng nhỏ các eventId đã xử lý, ghi trong cùng transaction với dòng sổ cái: lần giao thứ hai chạm unique constraint thì hiểu là đã xong.

Còn khi fraud timeout: ngoại lệ bay lên khối catch, chỉ một dòng warn, offset vẫn tiến như chưa từng có chuyện gì. Người vận hành chỉ phát hiện mất tiền khi đối soát cuối ngày lệch — lúc đó log warn đã trôi và không có bản sao sự kiện để xử lý lại. DLT tồn tại đúng để biến mất-âm-thầm thành một hàng đợi nhìn thấy được: sự kiện hỏng nằm đó, có cảnh báo, có quy trình xử lý tay.

### Bản sửa đề xuất

~~~java
@KafkaListener(topics = "payment.events.v1", groupId = "payment-ledger",
               containerFactory = "paymentListenerFactory")
public void onMessage(ConsumerRecord<String, PaymentEvent> record, Acknowledgment ack) {
    PaymentEvent event = record.value();
    validate(event); // eventId/amount/currency hop le; sai vinh vien -> NonRetryable, di DLT
    ledgerService.recordOnce(event); // 1 TX: insert processed_events(event_id UNIQUE) + LedgerEntry PENDING + outbox
    ack.acknowledge(); // chi ack sau khi DB da commit xong: crash truoc day -> redeliver -> lan 2 la no-op
}
~~~

- **Cấu hình:** đặt {{enable-auto-commit: false}} và ack-mode thủ công (MANUAL_IMMEDIATE) cho container factory; {{max.poll.records}} giảm xuống khoảng 100 và tính lại theo thời gian ghi DB đo được (p99 một transaction vài chục mili giây → một lượt poll vài giây, cách xa hạn 300 giây). Đừng chữa cháy bằng cách nâng {{max.poll.interval.ms}} lên thật cao: con số đó chỉ che đi việc một lượt poll ôm việc quá lâu.
- **Chống trùng:** {{recordOnce}} chạy trong một transaction duy nhất gồm ba bước ghi: dòng đánh dấu eventId trong bảng processed_events có unique constraint, dòng sổ cái PENDING, và một dòng outbox (thư chờ gửi) cho bước kiểm tra gian lận. Lần redeliver thứ hai gặp unique constraint thì coi như đã xử lý xong và ack bình thường. Kafka transaction (exactly-once trong nội bộ Kafka) không thay được việc này, vì nửa còn lại của việc nằm ở PostgreSQL: không hệ thống phân tán nào đảm bảo đúng-một-lần xuyên qua hai hệ lưu trữ khác nhau, nên phía ghi phải tự khử trùng.
- **Đưa fraud ra khỏi vòng poll:** listener chỉ làm việc nhanh trong transaction trên (ghi sổ PENDING kèm outbox) rồi ack. Một worker riêng đọc outbox, gọi fraud với connect timeout khoảng 300 mili giây và read timeout khoảng 3 giây (p99 hiện tại 2 giây) và cập nhật trạng thái APPROVED/REJECTED. Đánh đổi cần nói rõ khi review: sổ cái ở trạng thái PENDING một lúc thay vì đã kiểm tra gian lận ngay — nếu nghiệp vụ bắt buộc phải chặn tiền trước khi ghi sổ thì phương án thay thế là giữ lời gọi đồng bộ nhưng phải tính lại {{max.poll.records}} theo công thức thời gian-xử-lý-nhân-số-thư nhỏ hơn nhiều so với hạn poll, đồng thời tăng số partition và consumer; với tải 120 sự kiện/giây mà mỗi sự kiện giữ thread 2 giây thì cần hàng trăm thread song song, tức là phương án đồng bộ không scale nổi ở tải này.
- **Lỗi tạm thời và lỗi vĩnh viễn đi hai đường khác nhau:** gắn error handler vào container factory — lỗi tạm thời (timeout, HTTP 503, DB chớp lỗi) được retry với backoff tăng dần vài lần; lỗi vĩnh viễn (sai định dạng, eventId trống, HTTP 4xx do dữ liệu) hoặc hết số lần retry thì đẩy sang topic {{payment.events.v1.DLT}} kèm header ghi topic, partition, offset gốc để đối chiếu, và phát cảnh báo vận hành. DLT không phải thùng rác: cần quy trình xem, sửa dữ liệu rồi replay (phát lại) có kiểm soát.
- **Gỡ bỏ dữ liệu nhạy cảm khỏi log:** dòng log chỉ giữ eventId, walletId dạng rút gọn và số tiền; tuyệt đối không log số thẻ đầy đủ. Nếu cần tra cứu một giao dịch cụ thể, eventId là đủ để tìm lại trong sổ cái.

### Test cần thêm trước khi approve

- **Test crash giữa chừng bằng Testcontainers (PostgreSQL + Kafka thật):** xử lý sự kiện tới bước ghi DB xong thì giết consumer trước khi ack, cho Kafka giao lại; assert chỉ có đúng một dòng sổ cái và một dòng processed_events, biên lai không gửi lần hai.
- **Test offset không tiến khi xử lý lỗi:** cấu hình fraud giả lập timeout tạm thời; assert offset chưa commit, sự kiện được retry và cuối cùng xử lý thành công mà không trùng sổ.
- **Test thư độc vào DLT:** gửi một sự kiện amount âm hoặc thiếu eventId; assert sau số lần retry quy định sự kiện nằm trong DLT kèm header offset gốc, và các sự kiện đứng sau trong cùng partition vẫn được xử lý tiếp.
- **Test giới hạn poll:** giả lập fraud chậm 2 giây trong worker và burst 500 sự kiện; assert trong log không xuất hiện sự kiện consumer rời khỏi nhóm (leave group) và rebalance, thời gian một lượt poll nằm trong ngân sách đã tính.
- **Test log không chứa số thẻ:** chụp toàn bộ log của consumer khi xử lý một sự kiện có số thẻ mẫu; assert chuỗi số thẻ không xuất hiện, chỉ còn eventId và số tiền.
- **Test executor có giới hạn:** bơm tải vượt quá sức chứa ở giả lập fraud chậm; assert số thread bị chặn ở mức cấu hình và hàng đợi chờ được quan sát bằng metric, thay vì thread phình vô hạn.

### Cách viết comment review

- Blocker: "Auto-commit mỗi 5 giây đánh dấu xong trước khi thread ngầm kịp ghi sổ: pod chết đúng lúc task ghi sổ còn nằm trong hàng đợi là mất sự kiện vĩnh viễn mà không có lỗi nào trong log. Đề xuất tắt auto-commit, ack thủ công sau khi transaction ghi sổ commit xong như bản sửa."
- Blocker: "Ledger chưa có unique theo eventId nên mỗi lần Kafka giao lại sau rebalance là một dòng sổ trùng. Đề xuất bảng processed_events với unique(event_id) ghi cùng transaction với dòng sổ; lần giao thứ hai sẽ thành no-op."
- Blocker: "Khối catch nuốt mọi Exception rồi offset vẫn tiến: fraud timeout hay dữ liệu hỏng đều biến mất âm thầm tới khi đối soát cuối ngày lệch tiền. Đề xuất phân loại lỗi tạm thời retry, lỗi vĩnh viễn vào DLT kèm cảnh báo."
- Blocker: "Log INFO đang in nguyên số thẻ: log trung tâm lưu 30 ngày và nhiều người xem được. Đề xuất chỉ log eventId và số tiền, bỏ hẳn trường card."
- Major: "500 thư nhân 2 giây REST là khoảng 1.000 giây cho một lượt poll, vượt hạn 300 giây nên consumer sẽ bị thu hồi partition liên tục. Đề xuất đưa fraud xuống worker qua outbox như bản sửa, listener chỉ ghi DB nhanh trong transaction."
- Khen phần làm tốt (validate amount ở tầng service rõ ràng, unit test happy path và timeout có sẵn) và hẹn pair 45 phút về mô hình at-least-once trước khi sửa, vì đây là chỗ dễ hiểu nhầm nhất giữa producer và consumer.

> Senior tip: Khi review consumer Kafka, mình vẽ một đường thẳng thời gian gồm bốn mốc — nhận thư, xử lý xong, ghi DB commit, commit offset — rồi hỏi tại mỗi khoảng giữa hai mốc liên tiếp: tắt máy ở đây thì mất gì, trùng gì, ai phát hiện ra. Hầu hết sự cố mất/trùng sự kiện trên production đều nằm ở một khoảng như vậy: auto-commit đặt mốc cuối lên trước mốc xử lý, async fire-and-forget đặt mốc xử lý ra ngoài tầm nhìn của container, còn catch nuốt lỗi thì đặt mốc mất việc vào im lặng. Ba câu hỏi đó đáng giá hơn mọi checklist thuộc lòng.`,
  rubric: [
    'Chỉ ra enable-auto-commit=true kết hợp xử lý async (submit rồi return) làm offset được commit trước khi ghi sổ xong nên crash là mất vĩnh viễn sự kiện, đề xuất tắt auto-commit và ack thủ công sau khi DB commit',
    'Chỉ ra không khử trùng theo eventId (không bảng processed events, không unique constraint) nên redeliver sau rebalance tạo dòng sổ cái trùng, đề xuất ghi dấu eventId duy nhất trong cùng transaction với dòng sổ',
    'Chỉ ra catch Exception nuốt lỗi không retry không DLT làm sự kiện biến mất âm thầm, đề xuất phân loại lỗi tạm thời retry với backoff và lỗi vĩnh viễn hoặc hết retry thì vào dead letter topic kèm cảnh báo',
    'Chỉ ra log in nguyên số thẻ là rò rỉ dữ liệu thẻ nhạy cảm vào log trung tâm, đề xuất bỏ trường card khỏi log chỉ giữ eventId và số tiền',
    'Tính được một lượt poll 500 thư nhân khoảng 2 giây vượt max.poll.interval.ms 300 giây gây leave group và rebalance, đề xuất đưa fraud ra khỏi vòng poll qua outbox và worker riêng, kèm connect/read timeout cho RestClient',
    'Nhận xét executor newCachedThreadPool không giới hạn gây phình thread khi chậm, đề xuất pool hữu hạn có hàng đợi và metric quan sát được',
    'Đề xuất test crash giữa chừng bằng Testcontainers khẳng định không mất không trùng, test thư độc vào DLT, test log không chứa số thẻ và test không rebalance khi fraud chậm',
  ],
  tags: ['code-review', 'kafka', 'consumer', 'auto-commit', 'at-least-once', 'redelivery', 'deduplication', 'dead-letter-topic', 'max-poll-interval', 'rebalance', 'pii', 'pull-request'],
},
{
  id: 'lab-review-015',
  category: 'review',
  title: 'PR "API tìm kiếm khách hàng cho back-office": review trước khi merge',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Core Banking** (Spring Boot 3.3, Java 21, PostgreSQL 15, Spring Security 6). Một đồng nghiệp mở PR #2210 thêm API tìm kiếm khách hàng cho màn hình back-office nội bộ (nghĩa là chỉ dùng trong công ty, không mở ra internet): nhân viên nhập từ khóa, chọn chi nhánh, bấm vào cột để sắp xếp trên lưới dữ liệu. Bảng customers có khoảng 300.000 dòng. Có hai loại người dùng: nhân viên chi nhánh (chỉ được xem khách hàng của chi nhánh mình) và quản trị back-office (xem được tất cả). Yêu cầu: **không rò dữ liệu của chi nhánh khác, không lộ thông tin đăng nhập, lưới mượt ở 300.000 khách hàng**.

Trước khi đọc code, nắm sáu thuật ngữ rồi mới review:

- **SQL injection** là lỗi khi dữ liệu người dùng gửi lên bị nối thẳng vào câu lệnh SQL thay vì chỉ được coi là một giá trị. Ví dụ đời thường: ô "sắp xếp theo" lẽ ra chỉ là một lựa chọn từ danh sách đóng, nhưng code lại chép nguyên văn những gì người dùng gõ vào cuối câu truy vấn, nên kẻ tấn công gõ vào đó một biểu thức SQL của riêng mình và database sẽ chạy nó.
- **ORDER BY** là mệnh lệnh sắp xếp kết quả. Điểm khó hay bị hiểu nhầm: tên cột và hướng sắp xếp (ASC/DESC) là **định danh** trong câu lệnh chứ không phải giá trị, nên không thể dùng dấu chấm hỏi giữ chỗ (placeholder, cách truyền tham số an toàn của JDBC PreparedStatement) cho chúng. Đặt chuỗi của người dùng vào vị trí này bằng placeholder chỉ cho kết quả sắp xếp theo một hằng số, vô tác dụng. Cách sửa chuẩn là **danh sách cho phép (allowlist)**: người dùng chọn một mã như NAME, server tự ánh xạ sang đúng một đoạn SQL cố định do lập trình viên viết.
- **Entity và DTO**: entity là khuôn dữ liệu khớp với bảng trong database (có cả những cột nội bộ không bao giờ được đưa ra ngoài). DTO (data transfer object) là bản sao gọn chỉ chứa đúng các trường màn hình cần. Trả thẳng entity ra JSON có nghĩa là mọi getter của entity đều thành dữ liệu công khai.
- **passwordHash** là mật khẩu đã băm (thường bằng bcrypt): mật khẩu gốc không lưu, chỉ lưu kết quả băm một chiều. Nó không phải mật khẩu thô nhưng vẫn là **vật liệu đăng nhập**: kẻ tấn công lấy được bản băm có thể thử đoán mật khẩu offline không giới hạn tốc độ, và nếu người dùng tái sử dụng mật khẩu thì hậu quả lan sang hệ thống khác.
- **N+1 query**: câu truy vấn chính lấy N dòng, rồi với mỗi dòng code lại bắn thêm một truy vấn phụ (tính ra 1 + N truy vấn). Giống việc lấy danh sách 20 học sinh cần một lượt, rồi đi hỏi tên lớp của từng em bằng 20 chuyến riêng.
- **Phân quyền theo dòng (row-level)**: kiểm tra quyền không chỉ ở cửa ra vào ("đã đăng nhập chưa", "có vai trò back-office không") mà còn ở từng dữ liệu ("khách hàng này thuộc chi nhánh của người đang hỏi không"). Nhân viên chi nhánh A là người dùng hợp lệ, nhưng dữ liệu chi nhánh B vẫn phải vô hình với người đó — kể cả khi người đó tự sửa tham số chi nhánh trên address bar.

Đọc mô tả PR và ba file code kèm theo rồi viết review như trên GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa. Hãy đọc theo thứ tự rủi ro: dữ liệu nào bị lộ ra ngoài (bảo mật) → ai xem được dữ liệu của ai (phân quyền) → truy vấn có bị lợi dụng không (injection) → tải 300.000 dòng có chịu nổi không (hiệu năng).`,
  artifacts: [
    { name: 'PR-2210.md', lang: 'text', content: `PR #2210  feat(admin): customer search API for back-office grid
Author: hoa.nguyen   Reviewers: you, lead.pham   Base: release/2026.12

## What
- GET /api/admin/customers?keyword=&branchId=&sort=created_at,desc
  (grid tren UI gui len ten cot + huong sap xep dang chuoi "cot,asc|desc")
- CustomerSearchService dung JdbcTemplate, tra List<Customer>
- Sau khi lay khach, service dien them ten chi nhanh vao field branchName
- GET /api/admin/customers/{id} dung de click xem chi tiet nhanh

## Why
Thay the man hinh cu khoi chay. Bang customers hien co ~300.000 dong.
Nguoi dung: nhan vien chi nhanh (staff) va quan tri back-office (admin).

## Notes tu tac gia
- API chi dung noi bo sau dang nhap nen chua them @PreAuthorize, tinh sau
- Da chan cac tu nguy hiem: sort chua "drop" hoac ";" se bi tu choi
- UI chua co phan trang: "keo het de khoi can xu ly them o frontend"
- Test tren seed 5 khach hang: tim, loc, sap xep deu dung` },
    { name: 'CustomerSearchController.java', lang: 'java', content: `import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * API noi bo cho man hinh back-office: nhan vien tim khach theo
 * tu khoa, loc theo chi nhanh va sap xep theo cot tren grid.
 */
@RestController
@RequestMapping("/api/admin/customers")
public class CustomerSearchController {

    private final CustomerSearchService service; // line 16

    public CustomerSearchController(CustomerSearchService service) {
        this.service = service;
    }

    @GetMapping // line 22: khong co @PreAuthorize tren method nay
    public List<Customer> search( // line 23: tra thang entity Customer ra JSON
            @RequestParam(required = false) String keyword, // line 24
            @RequestParam(required = false) Long branchId,  // line 25: chi nhanh do client tu chon
            @RequestParam(defaultValue = "created_at,desc") String sort) { // line 26: sort tho tu client
        // Luu y: grid hien tai keo het danh sach (khong phan trang o UI)
        // nen endpoint nay phai tra ve tat ca ket qua mot lan
        return service.search(keyword, branchId, sort); // line 29
    }

    @GetMapping("/{id}") // line 32
    public Customer detail(@PathVariable Long id) { // line 33: cung tra entity, khong kiem tra chi nhanh
        return service.getById(id); // line 34
    }
}` },
    { name: 'CustomerSearchService.java', lang: 'java', content: `import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;

@Service
public class CustomerSearchService {

    private final JdbcTemplate jdbc;          // line 12
    private final BranchRepository branches;  // line 13

    // constructor omitted

    public List<Customer> search(String keyword, Long branchId, String sort) { // line 17
        if (sort != null && (sort.toLowerCase().contains("drop") || sort.contains(";"))) { // line 18
            throw new IllegalArgumentException("sort khong hop le"); // line 19: blacklist check
        }
        String orderBy = (sort == null || sort.isBlank()) ? "created_at DESC" : sort; // line 21: giu nguyen sort client gui
        String sql = "SELECT c.id, c.full_name, c.phone, c.email, c.branch_id, " // line 22
                + "c.password_hash, c.status, c.created_at FROM customers c " // line 23
                + "WHERE c.branch_id = ? AND (c.full_name LIKE ? OR c.phone LIKE ?) " // line 24
                + "ORDER BY " + orderBy; // line 25: NOI CHUOI sort vao SQL
        List<Customer> customers = jdbc.query(sql, customerRow(), // line 26: cac gia tri duoc bind bang ?, rieng sort thi khong
                branchId, likePattern(keyword), likePattern(keyword));
        customers.forEach(c -> c.setBranchName( // line 28: dien ten chi nhanh cho tung dong
                branches.findById(c.getBranchId()) // line 29: mot lan goi repository cho MOI dong (N+1)
                        .map(Branch::getName).orElse("?")));
        return customers; // line 31: khong LIMIT, khong phan trang
    }

    public Customer getById(Long id) { // line 34
        String sql = "SELECT c.id, c.full_name, c.phone, c.email, c.branch_id, "
                + "c.password_hash, c.status, c.created_at FROM customers c WHERE c.id = ?";
        return jdbc.queryForObject(sql, customerRow(), id); // line 37: khong kem dieu kien chi nhanh
    }

    private String likePattern(String keyword) { // line 40
        String kw = keyword == null ? "" : keyword.trim(); // line 41: khong escape % va _
        return "%" + kw + "%"; // line 42: wildcard cua client thanh wildcard SQL
    }

    private RowMapper<Customer> customerRow() { // line 45
        return (ResultSet rs, int rowNum) throws SQLException -> { // line 46
            Customer c = new Customer(); // line 47
            c.setId(rs.getLong("id"));
            c.setFullName(rs.getString("full_name"));
            c.setPhone(rs.getString("phone"));
            c.setEmail(rs.getString("email"));
            c.setBranchId(rs.getLong("branch_id"));
            c.setPasswordHash(rs.getString("password_hash")); // line 53: nap ca hash vao entity se bi Jackson ghi ra JSON
            c.setStatus(rs.getString("status"));
            Timestamp ts = rs.getTimestamp("created_at");
            c.setCreatedAt(ts == null ? null : ts.toInstant());
            return c;
        };
    }
}` },
    { name: 'Customer.java', lang: 'java', content: `import java.time.Instant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

@Entity
@Table(name = "customers")
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // line 15
    private Long id; // line 16

    @Column(name = "full_name")
    private String fullName;

    @Column(name = "phone")
    private String phone;

    @Column(name = "email")
    private String email;

    @Column(name = "branch_id")
    private Long branchId; // line 28: khoa ngoai toi chi nhanh dang so thuan

    @Column(name = "password_hash") // line 30: khong co @JsonIgnore o day
    private String passwordHash; // line 31: Jackson se ghi getter nay ra JSON

    @Column(name = "status")
    private String status;

    @Column(name = "created_at")
    private Instant createdAt;

    @Transient
    private String branchName; // line 40: service tu dien ten chi nhanh vao sau moi dong

    // getters/setters omitted: co ca getPasswordHash() cho field o tren (line 42)
}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại API tìm kiếm cho đúng (sắp xếp an toàn, phân quyền theo chi nhánh, dữ liệu trả ra, phân trang và truy vấn) và giải thích từng lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo rủi ro dữ liệu: tham số sort đi thẳng vào SQL ở đâu, branchId do ai chọn, entity trả ra JSON mang theo những trường nào, @PreAuthorize có mặt ở đâu không. Nhân viên chi nhánh A có cách nào xem khách chi nhánh B chỉ bằng sửa tham số trên trình duyệt?',
    'Đếm truy vấn và đếm dữ liệu: service lấy bao nhiêu dòng một lần, mỗi dòng lại gọi repository thêm mấy lần, payload JSON của 300.000 khách nặng khoảng bao nhiêu nếu mỗi khách vài trăm byte?',
    'Thử qua mặt blacklist ở dòng 18 bằng một biểu thức không chứa chữ drop và không có dấu chấm phẩy. Và thử nghĩ: vì sao không thể thay đoạn nối chuỗi bằng một dấu chấm hỏi giữ chỗ ở vị trí ORDER BY?',
  ],
  answer: `**Tóm tắt:** API này có bốn blocker: **tham số sort được nối thẳng vào SQL (SQL injection đúng nghĩa, blacklist chặn drop không cứu được), không có phân quyền nên nhân viên chi nhánh nào cũng xem được mọi chi nhánh, entity mang passwordHash bị ghi thẳng ra JSON, và toàn bộ 300.000 khách được trả về trong một lần gọi không phân trang**. Cộng thêm N+1 khi điền tên chi nhánh và dữ liệu cá nhân (số điện thoại, email) bị trả rộng không cần thiết. Không approve; cả bốn blocker đều sửa được gọn bằng allowlist cho sort, ép phạm vi chi nhánh từ phía server, DTO chỉ chứa trường hiển thị, và đặt giới hạn trang ở server.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Service 18–25 | Sort của client được nối thẳng vào chuỗi SQL sau chữ ORDER BY; chỉ chặn chữ drop và dấu chấm phẩy bằng blacklist | **SQL injection**: ví dụ payload chứa CASE WHEN và subquery đọc giá trị password_hash của một bản ghi, không chứa drop và không chứa chấm phẩy nên blacklist không chặn, qua nhiều lần request với thứ tự kết quả khác nhau để dò từng ký tự của bản băm mật khẩu |
| Blocker | Controller 22–26 | Không có @PreAuthorize; branchId do client tự chọn và truyền thẳng xuống SQL | Bất kỳ tài khoản nhân viên đã đăng nhập nào cũng đổi branchId là xem được khách của **mọi chi nhánh khác** — lỗi phân quyền theo dòng, đúng loại dữ liệu nội bộ nhạy cảm nhất |
| Blocker | Controller 23 + Entity 30–31 | Trả thẳng entity Customer ra JSON; entity có getPasswordHash() và không có @JsonIgnore | Mọi phản hồi đều kèm **passwordHash của từng khách**: bản băm bcrypt bị lộ ra ngoài có thể bị đoán mật khẩu offline không giới hạn |
| Blocker | Service 31 + Controller 29 | Không phân trang, không LIMIT: trả toàn bộ kết quả một lần | 300.000 khách nhân vài trăm byte JSON là payload cỡ chục tới cả trăm MB trong một request: treo màn hình, tốn bộ nhớ heap của JVM, một nhân viên mở lưới là cả cụm khựng lại |
| Major | Service 28–29 | Sau truy vấn chính, mỗi khách lại gọi findById một lần để lấy tên chi nhánh | **N+1**: trang 20 khách thành 21 lần gọi repository, không phân trang thành khoảng 300.001 lần gọi; vì mỗi lời gọi repository là một transaction riêng nên không trông cậy được vào cache của persistence context |
| Major | Service 22–24 + Entity 18–25 | Trả cả email và số điện thoại thô cho mọi nhân viên được xem | Dữ liệu cá nhân bị phơi rộng quá mức cần thiết cho vai trò chi nhánh; không có ghi nhật ký ai đã tìm/xem khách nào để truy vết |
| Major | Service 41–42 | Từ khóa được bọc % hai bên mà không escape ký tự % và _ do người dùng nhập | Người dùng gõ % là khớp mọi dòng; đồng thời mẫu %từ-khóa% có % ở đầu nên không dùng được index cây B thường, mỗi lần tìm là một vòng quét toàn bảng 300.000 dòng cộng thêm một vòng đếm tổng trang |
| Minor | Controller 26 | Sort là chuỗi tự do "cột,hướng" không có danh sách trường hợp lệ | Người dùng gõ sai tên cột là lỗi 500 thay vì 400; khi thêm phân trang, sắp xếp chỉ theo created_at mà không có id làm mốc phụ sẽ khiến cùng một khách xuất hiện ở hai trang hoặc mất giữa các trang vì nhiều dòng bằng nhau ở cột đó |

### Vì sao không dùng placeholder cho chỗ ORDER BY

Nhiều người sửa injection bằng phản xạ: đổi đoạn nối chuỗi thành dấu chấm hỏi như các tham số giá trị khác. Với giá trị (tên chi nhánh, từ khóa) thì đúng — JdbcTemplate gọi PreparedStatement.setString và database luôn coi đó là dữ liệu, không bao giờ là lệnh. Nhưng tên cột và ASC/DESC là **định danh** (identifier/thứ tự sắp xếp), không phải giá trị: một placeholder ở đó chỉ là một hằng số, kết quả sắp xếp theo hằng số thì như không sắp xếp. PostgreSQL cũng không cho truyền tên cột qua tham số. Vì vậy ở vị trí này an toàn chỉ đến từ việc **server tự sinh đoạn SQL**: client chỉ được chọn từ một danh sách mã đóng (tên cột hiển thị trên lưới), còn chuỗi SQL thật và hướng ASC/DESC là hằng số do lập trình viên viết, không một ký tự nào của client lọt vào câu lệnh. Danh sách đen (blacklist) chặn vài từ khóa thì ngược lại: luôn thiếu một cách lách — payload CASE WHEN ở bảng trên không chứa drop, không chứa chấm phẩy, vậy mà vẫn đọc được dữ liệu.

### Phân quyền theo chi nhánh phải ép ở server, không tin tham số

@PreAuthorize chỉ giải quyết nửa bài toán: nó kiểm tra vai trò ở cửa vào (đã đăng nhập, có thuộc nhóm back-office không) nhưng không biết dòng dữ liệu nào thuộc chi nhánh của người đang hỏi. Nếu chỉ thêm @PreAuthorize rồi vẫn nhận branchId từ client, nhân viên chi nhánh A vẫn đổi số đó thành chi nhánh B là xem được — lỗi theo dòng vẫn nguyên vẹn. Cách làm đúng: lấy chi nhánh của người đang đăng nhập từ security context ở server (Spring Security Authentication), ép nó vào mệnh đề WHERE bất kể client gửi gì — gửi đúng chi nhánh của mình thì chạy bình thường, gửi sang chi nhánh khác thì từ chối 403. Chỉ vai trò quản trị back-office mới được chọn chi nhánh tùy ý. Một bẫy thực tế khi dùng @PreAuthorize trên Spring Boot 3 / Spring Security 6: phải có @EnableMethodSecurity bật method security, nếu không annotation đứng yên như trang trí mà không chặn gì — review nên kiểm tra cấu hình này trước khi kết luận đã an toàn.

### Bản sửa đề xuất

~~~java
@PreAuthorize("hasAnyRole('BACK_OFFICE_ADMIN', 'BRANCH_STAFF')")
@GetMapping
public Page<CustomerView> search(@RequestParam(required = false) String keyword,
                                 @RequestParam(required = false) Long branchId,
                                 @RequestParam(defaultValue = "CREATED_AT") CustomerSort sortField,
                                 @RequestParam(defaultValue = "DESC") SortDir dir,
                                 @PageableDefault(size = 20) Pageable pageable,
                                 Authentication auth) {
    var me = users.findByUsername(auth.getName()).orElseThrow();       // chi nhanh lay tu server
    if (me.isBranchStaff() && branchId != null && !me.branchId().equals(branchId)) {
        throw new AccessDeniedException("khac chi nhanh cua ban");      // ep theo dong o server
    }
    Long scope = me.isBranchStaff() ? me.branchId() : branchId;          // staff khong duoc chon chi nhanh
    Sort sort = Sort.by(dir == SortDir.ASC ? Direction.ASC : Direction.DESC,
                        CustomerSort.columnOf(sortField)).and(Sort.by("id")); // id la moc phut on dinh trang
    Pageable capped = PageRequest.of(pageable.getPageNumber(),
                                     Math.min(pageable.getPageSize(), 100), sort); // server dat tran trang
    return customers.search(scope, escapeLike(keyword), capped);         // tra DTO da chieu, khong tra entity
}
~~~

- **Sort theo allowlist hai lớp:** enum CustomerSort chỉ gồm các mã mà lưới thực sự cần, mỗi mã ánh xạ tới đúng một tên cột cố định viết sẵn trong code, hướng sắp xếp là enum ASC/DESC do server diễn giải — không còn chuỗi tự do nào của client đi vào SQL. Thêm cột sắp xếp mới nghĩa là sửa enum phía server, đó chính là cái giá phải trả (và là điểm kiểm soát đúng chỗ).
- **DTO thay entity:** định nghĩa record CustomerView chỉ gồm id, họ tên, số điện thoại (đã che một phần nếu vai trò không cần xem đủ), email rút gọn, tên chi nhánh và trạng thái — cố ý không có trường mật khẩu. Truy vấn dùng phép chiểu (projection) của JPA hoặc JOIN thẳng trong SQL: một câu SELECT nối bảng customers với bảng chi nhánh lấy sẵn branchName, và chỉ SELECT các cột DTO cần, không SELECT password_hash. Đây là phòng thủ theo chiều sâu: DTO thiếu trường thì dù ai đó quên @JsonIgnore, mật khẩu cũng không có đường ra.
- **Xoá N+1 bằng một JOIN:** tên chi nhánh lấy trong cùng câu truy vấn chính thay vì vòng lặp findById; trang 20 khách tốn đúng một truy vấn dữ liệu (cộng một truy vấn đếm tổng khi cần hiển thị tổng số trang). Nếu sau này DTO cần thêm tập thẻ hay tài khoản của khách, vẫn theo nguyên tắc này: JOIN FETCH hoặc truy vấn chiểu theo mẻ thay vì truy cập quan hệ lười trong vòng lặp.
- **Phân trang đặt trần ở server:** mặc định 20 dòng một trang, trần 100 dòng bất kể client xin bao nhiêu (ví dụ bằng cấu hình max-page-size của Spring Data web cộng kiểm tra tường minh như bản sửa). Sắp xếp luôn kèm id làm mốc phụ để thứ tự toàn phần ổn định giữa các trang. Tổng số trang hiển thị tốn thêm một truy vấn đếm; với từ khóa dạng %...% phải chấp nhận vòng quét bảng cho câu đếm đó hoặc bỏ hiển thị tổng chính xác — cần nói rõ đánh đổi này thay vì giả vờ miễn phí.
- **Tìm theo từ khóa:** escape ký tự % và _ trong input của người dùng trước khi bọc %, và cân nhắc chỉ tìm theo tiền tố nếu nghiệp vụ cho phép để dùng được index, hoặc thêm index chữ ba (pg_trgm trên PostgreSQL) nếu bắt buộc tìm chuỗi con. Ít nhất phải ghi nhật ký kiểm toán: ai tìm từ khóa gì, xem chi tiết khách nào, khi nào.

### Test cần thêm trước khi approve

- **Test injection qua sort:** gửi các payload gồm biểu thức CASE WHEN kèm truy vấn con đọc password_hash, chuỗi chứa chấm phẩy và UNION, và tên cột tùy tiện bất kỳ; assert mọi payload đều bị từ chối 400 và không dòng SQL nào do client sinh ra chạm tới database (kiểm tra bằng log câu lệnh hoặc bảng customers không bị suy ra qua thứ tự kết quả).
- **Test phân quyền theo chi nhánh:** đăng nhập bằng tài khoản chi nhánh A rồi gọi với branchId của chi nhánh B và gọi thẳng endpoint chi tiết của khách chi nhánh B; assert 403 và không một dòng dữ liệu của B xuất hiện. Tài khoản quản trị back-office gọi được mọi chi nhánh. Chưa đăng nhập là 401, vai trò không liên quan là 403.
- **Test không lộ mật khẩu:** gọi cả hai endpoint, assert JSON không chứa khóa passwordHash và chuỗi băm mẫu không xuất hiện trong toàn bộ body; thực hiện như kiểm tra hợp đồng (contract test) để lần sau thêm trường vào DTO cũng bị bắt.
- **Test phân trang và trần trang:** seed 250 khách; trang mặc định trả 20, xin size 250 chỉ nhận tối đa 100, duyệt hết các trang không trùng không sót nhờ mốc id phụ khi nhiều khách bằng nhau ở created_at.
- **Test số lượng truy vấn:** bật thống kê truy vấn của datasource trong test; với trang 20 khách assert số truy vấn không vượt quá một truy vấn dữ liệu cộng một truy vấn đếm, bắt được hồi quy N+1.
- **Test từ khóa chứa ký tự đặc biệt:** tìm với từ khóa là một dấu % duy nhất; assert chỉ các khách có dấu % thật trong dữ liệu mới khớp, không trả toàn bộ chi nhánh.

### Cách viết comment review

- Blocker: "Sort được nối thẳng vào SQL sau ORDER BY, còn blacklist chỉ chặn chữ drop: payload CASE WHEN đọc substring của password_hash không chứa drop nên vẫn lọt. ORDER BY không bind tham số được nên hướng sửa là enum allowlist phía server như bản sửa, client chỉ gửi mã cột."
- Blocker: "Endpoint chưa có @PreAuthorize và branchId do client chọn nên nhân viên chi nhánh A sửa một số là xem được khách chi nhánh B. Đề xuất @PreAuthorize cho vai trò, cộng ép chi nhánh từ Authentication ở server như bản sửa; nhớ kiểm tra @EnableMethodSecurity đã bật."
- Blocker: "Trả thẳng entity nên getPasswordHash() đi ra JSON theo mọi phản hồi. Đề xuất DTO chỉ gồm trường hiển thị và truy vấn chiểu chỉ SELECT những cột đó, bỏ hẳn password_hash khỏi câu SELECT."
- Blocker: "Không phân trang sẽ trả 300.000 khách một lần, payload cỡ chục tới cả trăm MB. Đề xuất Pageable mặc định 20, trần 100 đặt ở server, sort kèm id làm mốc phụ để các trang không trùng sót."
- Major: "Vòng lặp findById trong service là N+1 đúng nghĩa (mỗi lời gọi một transaction riêng nên không có cache nào cứu). Đề xuất JOIN lấy tên chi nhánh trong cùng câu truy vấn chính như bản sửa."
- Khen phần làm tốt (các tham số giá trị đã bind bằng placeholder đúng cách, chia controller/service rõ ràng) và đề nghị pair về allowlist cho sort, vì đây là bẫy hay gặp nhất khi tự nối SQL cho ORDER BY.

> Senior tip: Khi review một API tra cứu nội bộ, mình hỏi bốn câu: dữ liệu nhạy cảm nhất của entity có đường nào ra JSON không, người gọi có tự chọn được phạm vi dữ liệu thuộc về người khác không, đầu vào nào của client đang nằm trong câu lệnh thay vì đứng cạnh nó như một giá trị, và một lần gọi tệ nhất tải bao nhiêu dòng. Bốn câu này bắt được đúng bốn blocker của PR này. Đáng nhớ nhất là câu thứ ba: rất nhiều code đã bind tham số cẩn thận cho mọi chỗ trừ ORDER BY, vì định danh không bind được — đó là chỗ người viết tưởng đã an toàn nhất lại hở nhất.`,
  rubric: [
    'Chỉ ra sort được nối chuỗi vào SQL sau ORDER BY là SQL injection và blacklist chặn drop là không đủ (payload CASE WHEN không chứa drop vẫn lọt), đề xuất allowlist enum ánh xạ sang cột cố định phía server thay vì placeholder cho định danh',
    'Chỉ ra thiếu @PreAuthorize và branchId do client tự chọn nên nhân viên chi nhánh xem được khách chi nhánh khác, đề xuất phân quyền vai trò cộng ép phạm vi chi nhánh từ Authentication phía server và kiểm tra @EnableMethodSecurity',
    'Chỉ ra trả entity có getPasswordHash ra JSON làm lộ bản băm mật khẩu, đề xuất DTO chỉ chứa trường hiển thị với truy vấn chiểu không SELECT password_hash',
    'Chỉ ra không phân trang trả toàn bộ khoảng 300.000 dòng một lần gây payload khổng lồ và quá tải, đề xuất Pageable mặc định nhỏ với trần kích thước trang đặt ở server kèm mốc sắp xếp phụ ổn định',
    'Chỉ ra N+1 khi vòng findById điền tên chi nhánh cho từng dòng, đề xuất một câu JOIN lấy tên chi nhánh trong truy vấn chính và kiểm soát số truy vấn bằng test',
    'Nhận xét dữ liệu cá nhân số điện thoại và email bị trả rộng cho mọi nhân viên và thiếu nhật ký kiểm toán truy cập, đề xuất thu hẹp trường theo vai trò và ghi audit',
    'Đề xuất test: payload injection qua sort bị từ chối, truy cập chéo chi nhánh bị chặn, JSON không chứa passwordHash, trần trang được áp dụng và số truy vấn cho một trang bị giới hạn',
  ],
  tags: ['code-review', 'sql-injection', 'order-by', 'allowlist', 'authorization', 'row-level-security', 'password-hash', 'dto', 'pagination', 'n-plus-one', 'back-office', 'pull-request'],
},
{
  id: 'lab-review-016',
  category: 'review',
  title: 'PR "Cache Redis cho API tìm kiếm sản phẩm với bộ lọc động"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Catalog** của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7 dùng chung, 4 pod sau load balancer). API tìm kiếm sản phẩm cho phép khách lọc theo nhiều tiêu chí: danh mục, thương hiệu, khoảng giá, thuộc tính (màu, kích thước), sắp xếp, phân trang. Mỗi tổ hợp bộ lọc tạo ra một truy vấn phức tạp (JOIN nhiều bảng, full-text search), p95 khoảng 650 ms. Một dev mid mở PR thêm cache Redis bằng Spring Cache cho toàn bộ kết quả tìm kiếm. CI xanh (unit test pass với mock cache). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; đợt sale 11.11 dự kiến 12.000 request tìm kiếm mỗi phút, bộ lọc có tới 15 trường khác nhau, khách thường thay đổi bộ lọc liên tục.`,
  artifacts: [
    { name: 'PR-7520.md', lang: 'text', content: `PR #7520  perf(catalog): cache Redis cho product search API voi bo loc dong
Author: binh.le   Reviewers: ban, lead.minh   Base: release/2026.12

## What
- ProductSearchService.search(SearchCriteria): @Cacheable(value = "product-search", key = "#criteria")
- SearchCriteria la record chua 15 truong loc (categoryId, brandIds, priceMin, priceMax, attributes Map<String,String>, sort, page, size...)
- CacheConfig: RedisCacheManager voi Jackson serializer, TTL 10 phut
- ProductService.updateProduct(): cap nhat san pham, khong co evict cache tim kiem

## Why
- Tim kiem p95 = 650 ms, 80% thoi gian o PostgreSQL (full-text + JOIN)
- Sale 11.11: ~12.000 req/phut, bo loc 15 truong, khach thay doi lien tuc
- Mong muon giu latency duoi 50 ms khi cache hit

## Notes
- CI xanh: unit test mock cache, goi search() 1 lan voi 1 criteria, assert dung ket qua
- Test tay local (1 pod, Redis rieng): goi 2 lan cung criteria, lan 2 nhanh hon
- Chua test voi Redis dung chung; chua do hit rate voi bo loc that te; chua test khi san pham duoc cap nhat` },
    { name: 'ProductSearchService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ProductSearchService {

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;        // dung de tao key tu criteria

    @Cacheable(value = "product-search", key = "#criteria")   // line 10
    public Page<ProductSummary> search(SearchCriteria criteria) {   // line 11
        // Xay dung SQL dong dua tren criteria
        StringBuilder sql = new StringBuilder("""
            SELECT p.id, p.name, p.price, p.currency, p.image_url,
                   c.name AS category_name, b.name AS brand_name
            FROM products p
            JOIN categories c ON p.category_id = c.id
            JOIN brands b ON p.brand_id = b.id
            WHERE p.status = 'ACTIVE'
            """);
        List<Object> params = new ArrayList<>();

        if (criteria.categoryId() != null) {
            sql.append(" AND p.category_id = ?");
            params.add(criteria.categoryId());
        }
        if (criteria.brandIds() != null && !criteria.brandIds().isEmpty()) {
            sql.append(" AND p.brand_id IN (").append("?,".repeat(criteria.brandIds().size() - 1)).append("?)");
            params.addAll(criteria.brandIds());
        }
        // ... tuong tu cho priceMin, priceMax, attributes (JSONB contains), full-text search
        // line 35: ORDER BY duoc noi chuoi tu criteria.sort() (da validate allowlist)
        // line 40: LIMIT/OFFSET tu criteria.page(), criteria.size()

        var page = new PageImpl<>(jdbc.query(sql.toString(), productRowMapper(), params.toArray()),
                PageRequest.of(criteria.page(), criteria.size()), totalCount(sql, params));
        return page;
    }

    // updateProduct khong co @CacheEvict cho "product-search"
    @Transactional
    public void updateProduct(Long id, ProductUpdateRequest req) { /* ... */ }
}

record SearchCriteria(Long categoryId, List<Long> brandIds, BigDecimal priceMin, BigDecimal priceMax,
                      Map<String, String> attributes, String sort, int page, int size) {}  // line 55: khong co equals/hashCode

record ProductSummary(Long id, String name, BigDecimal price, String currency, String imageUrl,
                      String categoryName, String brandName) {}
` },
    { name: 'CacheConfig.java', lang: 'java', content: `@Configuration
public class CacheConfig {

    @Bean
    public RedisCacheManager cacheManager(RedisConnectionFactory factory) {
        var cfg = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(10))
                .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(
                        new Jackson2JsonRedisSerializer<>(Object.class)));   // line 12: Object.class
        return RedisCacheManager.builder(factory).cacheDefaults(cfg).build();
    }

    // Khong co KeyGenerator tu chinh: Spring mac dinh su dung SimpleKeyGenerator
    // -> goi criteria.toString() de tao key (record toString ke ca cac truong null)
}
` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  cache:
    type: redis
    redis:
      use-key-prefix: true
      time-to-live: 10m
      cache-null-values: true
  data:
    redis:
      host: redis.shared.internal
      port: 6379
      database: 0
      timeout: 2000ms
      lettuce:
        pool:
          max-active: 8

# Ghi chu PR: chua co CacheErrorHandler, chua co metric cache hit/miss
` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần cache cho API tìm kiếm cho đúng (khoá cache ổn định, invalidate khi dữ liệu liên quan thay đổi, serializer đúng kiểu, chống cache penetration, theo dõi hit rate) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: khách nhìn thấy dữ liệu cũ/sai (invalidate thiếu) -> Redis bị nổ vì số khoá vô hạn (key explosion) -> lỗi serializer ở lần hit thứ hai -> tìm kiếm không trả kết quả mới khi sản phẩm đổi trạng thái/giá -> không có quan sát hit rate. SearchCriteria là record tự sinh equals/hashCode dựa trên TẤT CẢ 15 trường (kể cả null) -> hai criteria chỉ khác nhau ở page/size vẫn tạo ra hai key khác nhau (fragmented), còn criteria rỗng tạo key rỗng. Map<String,String> attributes trong record: Jackson serialize thành JSON object, nhưng thứ tự key không đảm bảo -> hai Map cùng nội dung khác thứ tự sinh key khác nhau.',
    'Object.class ở CacheConfig dòng 12: lần miss ghi JSON bình thường, lần hit Jackson đọc thành LinkedHashMap thay vì Page<ProductSummary> -> ClassCastException. Page interface không phải record, Jackson không biết deserialize thành PageImpl.',
    'updateProduct() không evict cache "product-search": san pham doi gia/trang thai/danh muc -> cache tim kiem van tra du lieu cu toi khi het TTL 10 phut. Invalidate phai xu ly: san pham doi gi thi xoa key nao? (khong the xay het vi key phan man).',
    'Khong co CacheErrorHandler: Redis chậm/chet -> tim kiem loi 500 thay vi fallback ve PostgreSQL.',
    'Khong co metric hit/miss: khong biet cache co hieu qua hay khong, hit rate thap vi key phan man nhung nguoi ta tin rang cache dang chay tot.',
  ],
  answer: `**Tóm tắt:** PR có 4 blocker: khoá cache dùng thẳng record SearchCriteria (15 trường, equals/hashCode tự sinh) khiến số khoá bùng nổ (page/size/null/thứ tự Map attributes khác nhau = key khác), serializer Object.class gây ClassCastException ở lần hit thứ hai, updateProduct() không invalidate cache tìm kiếm nên khách thấy giá/cũ/trạng thái cũ, và không có CacheErrorHandler khiến Redis lỗi làm sập tìm kiếm. Thêm 3 major: key generation không ổn định (record toString), thiếu metric hit/miss, và TTL 10 phút quá dài cho dữ liệu tìm kiếm thay đổi liên tục. Không approve; đề xuất bản sửa khoá cache chuẩn hoá, invalidate dựa trên tag/event, serializer đúng kiểu, và fallback khi Redis lỗi.
 
### Giải thích thuật ngữ cho người mới
 
- **Cache key explosion (bùng nổ khoá cache)** là khi số lượng khoá khác nhau trong Redis tăng không kiểm soát. Ví dụ: API tìm kiếm cho phép 15 bộ lọc, mỗi bộ lọc có vài giá trị, cộng với page/size -> tổ hợp có thể lên tới hàng triệu key. Mỗi key chiếm bộ nhớ Redis, và Redis dùng chung maxmemory 2 GB với chính sách allkeys-lru sẽ tự đuổi các key ít dùng, trong đó có cả key nóng của các dịch vụ khác.
- **Cache penetration (xuyên(cache) không tồn tại)** là khi kẻ tấn công hoặc bot liên tục truy vấn các key chắc chắn không tồn tại (ví dụ categoryId không có, page vượt tổng số trang). Nếu cache-null-values=true và TTL dài, Redis sẽ nhét đầy các entry null vô nghĩa, đẩy ra các entry hữu ích.
- **Serializer Object.class** là một bẫy kinh điển: Spring Cache dùng Jackson để ghi object thành JSON. Khi đọc lại, Jackson cần biết kiểu đích để dựng đúng đối tượng. Nếu khai báo Object.class, Jackson chỉ thấy JSON object và trả về LinkedHashMap (bản đồ khoá-giá trị). Spring sau đó ép LinkedHashMap sang kiểu trả về của method (Page<ProductSummary>) -> ném ClassCastException. Lỗi chỉ xảy ra ở **lần gọi thứ hai (cache hit)**, lần đầu (miss) vẫn chạy bình thường nên unit test mock cache trong RAM không bao giờ bắt được.
- **Cache invalidation dựa trên tag/event** thay vì xoá từng key: vì key tìm kiếm bị phân mảnh (page 1, page 2, sort A, sort B... cho cùng một tổ hợp lọc), không thể liệt kê hết để xoá. Giải pháp: gán **tag** (ví dụ "product:123", "category:5") cho mỗi entry khi ghi, và khi sản phẩm 123 thay đổi thì xoá tất cả entry mang tag "product:123" bằng một lệnh Redis SCAN/DEL hoặc dùng Redis modules (Redisearch/Redisson). Cách đơn giản hơn không cần module: dùng **cache name có phiên bản** (product-search-v2) và đổi tên cache khi deploy thay đổi schema, hoặc dùng **Spring Cache abstraction với @CacheEvict(allEntries=true)** nhưng chỉ chấp nhận được khi lượng key nhỏ.
- **CacheErrorHandler** là điểm móc cho phép ứng dụng quyết định hành động khi Redis lỗi: log cảnh báo, tăng counter, và **cho phép đọc tiếp từ PostgreSQL** (fallback). Không có handler thì exception từ Lettuce ném thẳng ra controller -> 500.
 
### Các vấn đề theo mức độ
 
| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Service 10, Criteria 55 | @Cacheable key = "#criteria": SearchCriteria record equals/hashCode tự sinh dựa trên 15 trường (kể cả page, size, null, thứ tự Map) | **Key explosion**: hai request cùng lọc nhưng page 0 vs page 1 -> 2 key; attributes Map cùng giá trị khác thứ tự -> 2 key; criteria rỗng -> key rỗng. 12.000 req/phut nhân tổ hợp -> hàng triệu key trong Redis 2 GB dùng chung -> allkeys-lru đuổi key nóng của service khác, hit rate thap toi vi key phan man |
| Blocker | CacheConfig 12 | Jackson2JsonRedisSerializer(Object.class) | Lần hit thu 2: Jackson doc JSON thanh LinkedHashMap, Spring ep sang Page<ProductSummary> -> **ClassCastException**, tim kiem tra 500 o cao diem. Unit test mock SimpleCacheManager khong bat duoc |
| Blocker | Service 45–50 (updateProduct) | Cap nhat san pham (gia, trang thai, danh muc) khong co @CacheEvict cho "product-search" | Khach tiep tuc thay gia cu, san pham da ngung kinh doanh van hien trong ket qua tim kiem toi het TTL 10 phut. Invalidate khong the xoa tung key vi key da phan man (page/size/sort) |
| Blocker | application.yml / CacheConfig | Khong co CacheErrorHandler, Redis timeout 2 giay | Redis cham/chet -> Lettuce nem exception -> tim kiem tra 500 cho tat ca khach, trong khi PostgreSQL van khoe. Cache phai la lop dem vo hinh, hong thi bo qua |
| Major | Criteria 55 / CacheConfig (mac dinh) | Key generation dung record toString() (ke ca truong null, thu tu Map khong on dinh) | Key khong on dinh: cung mot y nghia nghiep vu co the sinh ra nhieu key khac nhau. Khong the debug/do hit rate duoc vi key khong co nghia nghiep vu |
| Major | CacheConfig / application.yml | Khong co metric cache hit/miss (Micrometer + Spring Cache metrics) | Khong biet cache co hieu qua hay khong. Hit rate thap vi key phan man nhung nguoi ta tin rang cache dang chay tot, khong canh bao khi hit rate giam |
| Major | application.yml 8 | TTL 10 phut dung chung cho tat ca ket qua tim kiem | Du lieu tim kiem thay doi lien tuc (gia flash sale, hang ve, trang thai). 10 phut la thoi gian qua dai de giu du lieu cu, nhung qua ngan de giam duoc load DB o cao diem. Can TTL ngau nhien (jitter) 5-15 phut de tranh thundering herd khi het han dong luc |
| Minor | Service 35 | ORDER BY noi chuoi tu criteria.sort() (da validate allowlist) | Da co allowlist nen an toan, nhung sort duoc dua vao key (thong qua criteria) lam phan man key nua. Nen tach sort ra khoi key cache, sap xep lai ket qua trong Java neu can |
| Minor | Service 11 | Tra ve Page<ProductSummary> (interface) thay vi PageImpl | Jackson khong biet deserialize Page interface. Can tra ve kieu concrete (PageImpl) hoac DTO trang tu dinh nghia (SearchPage<ProductSummary>) |
 
### Bản sửa đề xuất
 
~~~java
// 1. Khoa cache chuan hoa: chi chua cac truong loc nghiep vu (BO LOC), khong chua page/size/sort
public record SearchFilter(Long categoryId, List<Long> brandIds, BigDecimal priceMin, BigDecimal priceMax,
                           Map<String, String> attributes, String keyword) {
    // equals/hashCode chi tinh tren cac truong tren, attributes duoc chuan hoa (sap xep key)
    public Map<String, String> normalizedAttributes() {
        return attributes == null ? Map.of() : new TreeMap<>(attributes); // TreeMap sap xep key
    }
    @Override public boolean equals(Object o) { ... }  // chi so sanh cac truong loc, bo qua null
    @Override public int hashCode() { ... }
}
 
// 2. Cache name co phien ban, serializer dung kieu concrete
@Bean
RedisCacheManager cacheManager(RedisConnectionFactory f) {
    var cfg = RedisCacheConfiguration.defaultCacheConfig()
            .entryTtl(Duration.ofMinutes(5).plus(Duration.ofSeconds(new Random().nextInt(600)))) // jitter
            .disableCachingNullValues()   // khong cache ket qua rong (chong penetration)
            .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(
                    new Jackson2JsonRedisSerializer<>(SearchPage.class))); // SearchPage la DTO trang tu dinh nghia
    return RedisCacheManager.builder(f).cacheDefaults(cfg).build();
}
 
// 3. KeyGenerator tu chinh: tao key tu SearchFilter (da chuan hoa) + ten cache
@Bean
KeyGenerator searchKeyGenerator() {
    return (target, method, params) -> {
        SearchFilter filter = (SearchFilter) params[0];
        return "search:" + filter.categoryId() + ":" + filter.brandIds() + ":" + filter.priceMin() + ":" +
               filter.priceMax() + ":" + filter.keyword() + ":" + filter.normalizedAttributes().hashCode();
    };
}
 
// 4. Service: tach filter va paging, cache chi phan ket qua (List), sap xep/paging o Java
@Cacheable(value = "product-search-v3", keyGenerator = "searchKeyGenerator", condition = "#filter != null")
public List<ProductSummary> searchFiltered(SearchFilter filter) {
    // SQL chi lay du lieu loc, KHONG LIMIT/OFFSET/ORDER BY
    return jdbc.query(sql, productRowMapper(), params);
}
 
public Page<ProductSummary> search(SearchCriteria criteria) {
    SearchFilter filter = toFilter(criteria);
    List<ProductSummary> all = searchFiltered(filter);          // cache hit/miss o day
    List<ProductSummary> sorted = sortInJava(all, criteria.sort()); // sap xep o Java (toc do nhanh voi < 10k phan tu)
    int start = criteria.page() * criteria.size();
    return new PageImpl<>(sorted.stream().skip(start).limit(criteria.size()).toList(),
            PageRequest.of(criteria.page(), criteria.size()), all.size());
}
 
// 5. Invalidate bang tag (dung Redisson hoac Spring Data Redis SCAN): khi san pham doi, xoa tat ca key chua tag "product:<id>"
@Transactional
public void updateProduct(Long id, ProductUpdateRequest req) {
    // ... cap nhat DB ...
    // Sau commit: xoa cache bang tag
    TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
        @Override public void afterCommit() {
            redis.keys("product-search-v3:*").forEach(key -> {
                // Kiem tra tag trong value (can luu tag rieng) HOAC dung Redisson RMapCache voi tag
                // Cach nhe hon: doi ten cache sang product-search-v4 moi khi deploy co thay doi schema du lieu
            });
        }
    });
}
 
// 6. CacheErrorHandler: Redis loi -> log warn, fallback ve DB
@Bean
CacheErrorHandler cacheErrorHandler() {
    return new CacheErrorHandler() {
        public void handleCacheGetError(RuntimeException e, Cache cache, Object key) {
            log.warn("Cache GET error key={}, fallback to DB", key, e);
            metrics.increment("cache.get.error");
        }
        public void handleCachePutError(RuntimeException e, Cache cache, Object key, Object value) {
            log.warn("Cache PUT error key={}", key, e);
        }
        public void handleCacheEvictError(RuntimeException e, Cache cache, Object key) {
            log.warn("Cache EVICT error key={}", key, e);
        }
        public void handleCacheClearError(RuntimeException e, Cache cache) {
            log.warn("Cache CLEAR error", e);
        }
    };
}
~~~
 
- **Tách filter khỏi paging/sort**: Cache chỉ lưu danh sách sản phẩm đã lọc (List), paging và sort xử lý trong Java. Key chỉ chứa các trường lọc nghiệp vụ (categoryId, brandIds, priceMin, priceMax, keyword, attributes đã chuẩn hoá TreeMap). Giảm số key từ hàng triệu xuống vài nghìn tổ hợp thực tế.
- **Serializer đúng kiểu**: Dùng DTO trang tự định nghĩa {{SearchPage<ProductSummary>}} (record chứa content, totalElements, pageable) thay vì Page interface. Jackson deserialize đúng.
- **TTL có jitter**: {{Duration.ofMinutes(5).plus(random seconds)}} tránh hàng loạt key hết hạn cùng lúc gây thundering herd.
- **Không cache null/empty**: {{disableCachingNullValues()}} chống cache penetration (bot query key không tồn tại).
- **Invalidate bằng đổi phiên bản cache name**: Vì key tìm kiếm vẫn có thể phân mảnh (nhiều tổ hợp lọc chứa cùng sản phẩm), cách thực tế nhất không cần Redis module là **đổi tên cache khi deploy** (product-search-v3 -> v4) và để TTL tự dọn dẹp bản cũ. Nếu cần invalidate tức thì cho một sản phẩm, dùng Redisson {{RMapCache}} với tag hoặc ghi danh sách key liên quan vào một set riêng.
- **Fallback khi Redis lỗi**: {{CacheErrorHandler}} cho phép request tiếp tục đọc PostgreSQL, chỉ log cảnh báo và tăng metric.
- **Metric hit/miss**: Bật {{spring.cache.metrics.enabled=true}} (Spring Boot 3.3+) và Micrometer sẽ ghi {{cache.gets}}, {{cache.hits}}, {{cache.misses}} theo cache name. Đặt alert khi hit rate < 30% trong 5 phút.
 
### Test cần thêm trước khi approve
 
- **Test key explosion**: mô phỏng 10.000 request với tổ hợp lọc ngẫu nhiên (page/size/thứ tự attributes khác nhau), assert số key Redis sinh ra < 5.000 (không phân mảnh bởi page/size/sort/thứ tự Map).
- **Test ClassCastException**: gọi search() hai lần cùng filter với Redis thật (Testcontainers), assert lần hai trả đúng SearchPage<ProductSummary> không ném ClassCastException.
- **Test invalidate giá**: cache kết quả tìm kiếm, updateProduct() đổi giá sản phẩm trong kết quả, gọi lại search() -> assert thấy giá mới (sau khi deploy version cache mới hoặc TTL hết).
- **Test cache penetration**: gọi search() với categoryId không tồn tại 100 lần, assert Redis không có entry null (disableCachingNullValues).
- **Test Redis down**: dừng Redis, assert search() vẫn trả kết quả từ PostgreSQL (chậm hơn, không 500), log có.warn cache error.
- **Test hit rate metric**: bật Micrometer, chạy 100 request lặp lại cùng filter, assert cache.hits > 0, cache.misses = 1, hit rate hiển thị đúng.
- **Test TTL jitter**: đặt TTL cơ sở 1 phút + jitter, đo thời gian hết hạn thực tế của 100 key, assert phân bố trong khoảng 60-660 giây.
 
### Cách viết comment review
 
- Blocker: "Key dùng thẳng SearchCriteria record: page/size/sort/null/thứ tự Map tạo ra hàng triệu key khác nhau cho cùng một ý nghĩa lọc. Tách filter (key cache) ra khỏi paging/sort, chuẩn hoá attributes bằng TreeMap, tự viết equals/hashCode chỉ so sánh trường lọc."
- Blocker: "Serializer Object.class -> ClassCastException ở lần hit thứ hai. Unit test mock RAM không bắt được. Đổi sang SearchPage.class (DTO trang tự định nghĩa) như bản sửa."
- Blocker: "updateProduct không evict cache tìm kiếm. Khách thấy giá cũ 10 phút. Vì key phân mảnh không xoá được từng key, đề xuất đổi tên cache version (v3->v4) khi deploy, hoặc dùng Redisson tag."
- Blocker: "Không CacheErrorHandler -> Redis lỗi làm sập tìm kiếm. Thêm handler fallback ve DB + log warn + metric."
- Major: "Không metric hit/miss -> không biết cache có hiệu quả. Bật spring.cache.metrics.enabled, đặt alert hit rate < 30%."
- Khen phần làm tốt (SQL parameterized đúng cho giá trị, allowlist cho sort, tách service/controller) và đề nghị pair 30 phút về chiến lược invalidate cho cache tìm kiếm phân trang trước khi sửa.
 
> Senior tip: Cache cho API tìm kiếm/liệt kê phân trang là loại khó nhất vì **key tự nhiên bị phân mảnh bởi page/sort**. Ba nguyên tắc: 1) Cache **chỉ phần dữ liệu lọc (List)**, paging/sort làm trong Java. 2) Key **chỉ chứa trường lọc nghiệp vụ**, chuẩn hoá mọi thứ (TreeMap cho Map, sort cho List, bỏ null). 3) Invalidate **không bao giờ xoá từng key** được -> dùng **cache name versioning** (deploy đổi tên) làm chốt an toàn, Redisson tag cho invalidate tức thì nếu ngân sách cho phép. Mình từng thấy team cache Page object thẳng với key chứa page/size -> Redis 2 GB đầy key rác sau 1 giờ sale, hit rate 5%, PostgreSQL sập theo. Từ đó, quy tắc "cache List, paging ở Java, version tên cache" thành luật sắt.`,
  rubric: [
    'Chi ra key dung thang SearchCriteria record (15 truong ke page/size/null/thu tu Map) tao key explosion, de xuat tach filter ra khoi paging/sort, chuan hoa equals/hashCode/TreeMap',
    'Chi ra serializer Object.class gay ClassCastException o lan hit thu 2, de xuat DTO trang tu dinh nghia (SearchPage) va Jackson2JsonRedisSerializer(SearchPage.class)',
    'Chi ra updateProduct khong invalidate cache tim kiem, khach thay du lieu cu 10 phut, de xuat doi ten cache version khi deploy hoac Redisson tag',
    'Chi ra thieu CacheErrorHandler -> Redis loi lam sap tim kiem, de xuat fallback ve PostgreSQL + log warn + metric',
    'Chi ra thieu metric hit/miss, TTL khong co jitter, cache-null-values=true gay penetration, de xuat bat metrics, jitter, disable null',
    'De xuat test: key explosion < 5k key, ClassCastException bat bang Redis that, invalidate gia moi, penetration khong cache null, Redis down fallback, hit rate metric, TTL jitter phan bo',
  ],
  tags: ['code-review', 'redis', 'spring-cache', 'cache-key', 'key-explosion', 'pagination', 'serialization', 'classcastexception', 'cache-invalidation', 'cache-versioning', 'cache-penetration', 'cache-error-handler', 'micrometer', 'ttl-jitter', 'pull-request'],
},
{
  id: 'lab-review-017',
  category: 'review',
  title: 'PR "Spring Batch job đối soát cuối ngày: chunk, skip, retry và compensating transaction"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Finance** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, Spring Batch 5, 3 pod sau load balancer, container chạy múi giờ UTC). Mỗi ngày lúc 02:00 theo Asia/Ho_Chi_Minh, job Spring Batch đọc 2.5 triệu dòng sổ cái (ledger_entries) của ngày hôm trước, đối soát với số dư ví (wallet_balances), ghi bút toán điều chỉnh cho các ví lệch, và xuất báo cáo CSV cho kế toán. Yêu cầu: job phải hoàn thành trước 06:00, không được mất dòng nào, dòng lỗi phải cách ly để xử lý tay sau, và có thể chạy lại (restart) từ chỗ dừng. Một dev senior mở PR dùng Spring Batch: FlatFileItemReader (đọc từ file CSV export của hệ thống core banking), JdbcBatchItemWriter ghi điều chỉnh, chunk size 1.000, skip limit 100, retry limit 3. CI xanh (unit test pass với 100 dòng). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; khung triển khai 01:55–02:10, job bắn lúc 02:00.`,
  artifacts: [
    { name: 'PR-7535.md', lang: 'text', content: `PR #7535  batch(finance): daily reconciliation job voi Spring Batch (chunk, skip, retry)
Author: duc.nguyen   Reviewers: ban, lead.lan   Base: release/2026.12

## What
- ReconciliationJob: Spring Batch Job, 1 step (reconcileStep)
- Reader: FlatFileItemReader doc file CSV export tu core banking (2.5M dong, ~500 MB)
- Processor: ReconciliationProcessor doi soat tung dong, tra Adjustment hoac null (khop)
- Writer: JdbcBatchItemWriter ghi Adjustment vao bang adjustments (batch 1000)
- Chunk size: 1000, Skip limit: 100, Retry limit: 3 (Exception)
- Listener: JobCompletionNotificationListener gui email khi xong

## Why
- Thay the job @Scheduled cu (tim kiem lab-review-009/013) bang Spring Batch de co restartability, skip/retry, metric
- Ke toan can ket qua truoc 08:00, job du kien chay 3-4 gio
- File CSV core banking export xong luc 01:30, dat tai /data/inbound/ledger_YYYYMMDD.csv

## Notes
- CI xanh: unit test StepScopeTestUtils, mock reader/processor/writer, 100 dong mau
- Staging 1 pod: chay 10.000 dong mau, skip/retry dung, email gui duoc
- Chua test restart tu fail, chua test skip limit vuot, chua test retry khong idempotent, chua test compensating transaction
- Container mac dinh UTC, cron Quartz chua cau hinh zone` },
    { name: 'BatchConfig.java', lang: 'java', content: `@Configuration
@EnableBatchProcessing
@RequiredArgsConstructor
public class BatchConfig {

    private final DataSource dataSource;
    private final PlatformTransactionManager txManager;

    @Bean
    public Job reconciliationJob(JobRepository jobRepo, Step reconcileStep) {
        return new JobBuilder("reconciliationJob", jobRepo)
                .incrementer(new DailyJobTimestamper())   // line 14: tang ngay chay
                .listener(jobCompletionListener())
                .start(reconcileStep)
                .build();
    }

    @Bean
    public Step reconcileStep(JobRepository jobRepo) {
        return new StepBuilder("reconcileStep", jobRepo)
                .<LedgerEntry, Adjustment>chunk(1000, txManager)   // line 23
                .reader(ledgerReader(null))                        // line 24: @StepScope, file name tu jobParameter
                .processor(reconciliationProcessor())
                .writer(adjustmentWriter())
                .faultTolerant()
                .skipLimit(100)                                    // line 29
                .skip(IllegalArgumentException.class)              // line 30: chi skip exception nay
                .retryLimit(3)                                     // line 31
                .retry(TransientDataAccessException.class)         // line 32: chi retry exception nay
                .listener(chunkListener())
                .build();
    }

    @Bean
    @StepScope
    public FlatFileItemReader<LedgerEntry> ledgerReader(@Value("#{jobParameters['date']}") String dateStr) {
        var reader = new FlatFileItemReader<LedgerEntry>();
        reader.setResource(new FileSystemResource("/data/inbound/ledger_" + dateStr + ".csv")); // line 40
        reader.setLinesToSkip(1);  // header
        reader.setLineMapper(new DefaultLineMapper<>() {{
            setLineTokenizer(new DelimitedLineTokenizer() {{ setNames("wallet_id", "entry_date", "amount", "currency", "type"); }});
            setFieldSetMapper(new BeanWrapperFieldSetMapper<>() {{ setTargetType(LedgerEntry.class); }});
        }});
        reader.setStrict(false);   // line 47: khong bat loi file thieu cot
        return reader;
    }

    @Bean
    public ReconciliationProcessor reconciliationProcessor() {
        return new ReconciliationProcessor();   // line 52: stateful bean (giu Map walletId -> balance trong RAM)
    }

    @Bean
    public JdbcBatchItemWriter<Adjustment> adjustmentWriter() {
        var writer = new JdbcBatchItemWriter<Adjustment>();
        writer.setDataSource(dataSource);
        writer.setSql("""
            INSERT INTO adjustments (wallet_id, entry_date, expected_amount, actual_amount, difference, status)
            VALUES (:walletId, :entryDate, :expectedAmount, :actualAmount, :difference, 'OPEN')
            ON CONFLICT (wallet_id, entry_date) DO UPDATE SET
                expected_amount = EXCLUDED.expected_amount,
                actual_amount = EXCLUDED.actual_amount,
                difference = EXCLUDED.difference
            """);   // line 65: upsert de chong trung lap
        writer.setItemSqlParameterSourceProvider(new BeanPropertyItemSqlParameterSourceProvider<>());
        writer.setAssertUpdates(false);   // line 69: khong kiem tra so dong update
        return writer;
    }

    // ... listener, chunkListener, jobCompletionListener omitted de ngan gon
}
` },
    { name: 'ReconciliationProcessor.java', lang: 'java', content: `public class ReconciliationProcessor implements ItemProcessor<LedgerEntry, Adjustment> {

    private final Map<Long, BigDecimal> walletBalances = new HashMap<>();   // line 7: STATEFUL - luu toan bo so du 2.5M vi vao RAM
    private final JdbcTemplate jdbc;                                        // line 8: tiêm JdbcTemplate de lay so du

    public ReconciliationProcessor() {
        // load tat ca so du vao Map luc khoi tao (goi boi Spring khi tao bean)
        this.jdbc = null; // se duoc set sau boi setter injection
    }

    @Autowired
    public void setJdbcTemplate(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        loadAllBalances();   // line 20: NAP 2.5M DONG VAO RAM LUON KHI BEAN TAO
    }

    private void loadAllBalances() {
        jdbc.query("SELECT wallet_id, balance FROM wallet_balances WHERE entry_date = ?",
                (rs, rowNum) -> walletBalances.put(rs.getLong("wallet_id"), rs.getBigDecimal("balance")),
                LocalDate.now().minusDays(1));   // line 27: LocalDate.now() lay theo UTC container!
    }

    @Override
    public Adjustment process(LedgerEntry entry) {   // line 31
        BigDecimal expected = entry.getAmount();     // line 32: expected = so cai (file CSV)
        BigDecimal actual = walletBalances.get(entry.getWalletId());  // line 33: actual = so du vi
        if (actual == null) {
            actual = BigDecimal.ZERO;                // line 35: vi chua co so du -> mac dinh 0
        }
        if (expected.compareTo(actual) != 0) {       // line 37: compareTo dung
            return new Adjustment(entry.getWalletId(), entry.getEntryDate(), expected, actual,
                    actual.subtract(expected));
        }
        return null;   // khop -> tra null, writer se bo qua (JdbcBatchItemWriter khong ghi null)
    }
}
` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  batch:
    job:
      enabled: false          # line 4: tat auto-run, chay bang JobLauncher commandLineRunner
    jdbc:
      initialize-schema: always
  datasource:
    url: jdbc:postgresql://postgres:5432/wallet
    username: wallet_user
    password: \${DB_PASSWORD}
    hikari:
      maximum-pool-size: 20

  task:
    scheduling:
      pool:
        size: 1

# Cron Quartz cho job (chay rieng bang scheduler, KHONG dung @Scheduled)
quartz:
  cron: "0 0 2 * * ?"       # line 22: 02:00 UTC (container mac dinh) - SAI MUI GIO!
  timezone: UTC             # line 23: hardcode UTC

logging:
  level:
    org.springframework.batch: DEBUG
` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại job Spring Batch cho đúng (reader restartable, processor stateless, chunk size phù hợp, skip/retry phân loại đúng, compensating transaction, múi giờ, monitoring) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro tiền: OOM (processor nạp 2.5M vào RAM), sai múi giờ (cron UTC vs Asia/Ho_Chi_Minh), dữ liệu không nhất quán (processor stateful + restart), skip/retry không bao phủ lỗi thật, compensating transaction thiếu, monitoring mù. Processor dòng 7–20: Map walletBalances chứa 2.5 triệu entry -> ước tính 2.5M * (8+16+8) byte ~ 80 MB cho Map, cộng entry object ~ 200 MB, trong khi pod limit 1-2 GB -> OOM rủi ro cao. Chunk 1000: một transaction ghi 1000 adjustment, nếu lỗi ở item 999 -> rollback 1000 item, retry 3 lần -> ghi lại 1000 item, writer upsert ON CONFLICT -> idempotent nhung processor khong idempotent (stateful Map).',
    'FlatFileItemReader setStrict(false): file CSV thiếu cột (ví dụ amount) sẽ parse thành null/0 thay vì ném lỗi -> dòng độc lọt vào processor -> Adjustment sai tiền. Skip chi chi skip IllegalArgumentException, nhung cac loi khac (NullPointerException, DataAccessException, v.v.) se lam job FAILED ngay va khong co cach nao de bo qua.',
    'Retry chi retry TransientDataAccessException: loi giao dich tam thoi. Nhung loi ghi DB do unique constraint violation (ON CONFLICT da xu ly) hoac deadline exceeded khong duoc retry. Writer setAssertUpdates(false) -> khong biet insert/update that su bao nhieu dong.',
    'Cron Quartz 02:00 UTC = 09:00 Asia/Ho_Chi_Minh (da qua han khoa so 08:00). Container mac dinh UTC, cron hardcode UTC. Phai cau hinh timezone Asia/Ho_Chi_Minh cho Quartz HOAC dung @Scheduled voi zone nhu lab truoc.',
    'Job khong co compensating transaction: neu job fail o giua chua (vi skip limit vuot hoac loi khong skip), cac adjustment da ghi cho cac chunk truoc da commit (chunk transaction da xong). Chay lai job tu dau (restart) se ghi lai adjustment cho cac chunk da xong -> upsert ON CONFLICT cap nhat lai, NHUNG neu logic doi soat thay doi (vi du file CSV core banking da duoc chinh sua giua chua) thi adjustment cu se bi ghi de. Can co check: chi chay lai neu file CSV chua thay doi (checksum), hoac luu trang thai da xu ly tung file.',
    'ChunkListener / JobCompletionNotificationListener khong co metric: khong biet bao nhieu dong doc, bo qua, loi, thoi gian tung chunk. Khong the canh bao som khi toc do xu ly giam dan.',
  ],
  answer: `**Tóm tắt:** PR dùng Spring Batch đúng khuôn khổ nhưng có 4 blocker: processor stateful nạp 2.5 triệu số dư vào RAM (OOM rủi ro cao), cron Quartz hardcode 02:00 UTC (chạy 09:00 Việt Nam, trôi hạn khóa sổ 08:00), FlatFileItemReader setStrict(false) cho phép dòng CSV thiếu cột lọt thấu thành dữ liệu sai, và skip chỉ bắt IllegalArgumentException (các lỗi thực tế như NullPointerException, parse error, constraint violation không được skip -> job die ngay). Thêm 3 major: chunk size 1000 quá lớn cho retry/rollback, writer không assertUpdates nên không biết thực sự ghi bao nhiêu dòng, và thiếu compensating transaction/checksum khi restart. Không approve; đề xuất bản sửa processor stateless (JdbcCursorItemReader cho wallet_balances), cron Asia/Ho_Chi_Minh, strict reader, skip policy rộng, chunk size nhỏ, compensating logic.
 
### Giải thích thuật ngữ cho người mới

- **Spring Batch** là framework xử lý hàng loạt (batch processing) của Spring: chia việc lớn thành các **step**, mỗi step đọc (Reader), xử lý (Processor), ghi (Writer) theo **chunk** (mẻ). Mỗi chunk chạy trong một transaction: đọc chunk size item, xử lý, ghi, commit. Nếu lỗi, rollback chunk đó, có thể **skip** (bỏ qua item lỗi), **retry** (thử lại chunk), và **restart** (chạy lại từ chunk cuối cùng đã commit).
- **Chunk size** là số item trong một transaction. Chunk lớn (1000) -> ít transaction, nhanh hơn, nhưng rollback tốn kém, retry tốn kém, giữ kết nối DB lâu. Chunk nhỏ (100-200) -> an toàn hơn, dễ restart, nhưng nhiều transaction hơn.
- **Skip policy** quy định bao nhiêu item lỗi được bỏ qua trước khi job dừng. {{skipLimit(100)}} cho phép tối đa 100 item lỗi trong cả job. Quan trọng: {{skip(Exception.class)}} phải khớp với **loại exception thực tế ném ra** từ reader/processor/writer. Chỉ skip {{IllegalArgumentException}} là quá hẹp.
- **Retry policy** quy định thử lại chunk khi gặp exception tạm thời (transient). {{retryLimit(3)}} thử lại tối đa 3 lần. Chỉ retry {{TransientDataAccessException}} (Spring gom các lỗi DB tạm thời như deadlock, timeout). Lỗi vĩnh viễn (data integrity, constraint) không nên retry.
- **Processor stateful** nghĩa là processor giữ trạng thái (field non-static) giữa các lần {{process()}}. Spring Batch **không đảm bảo** processor là singleton an toàn cho restart: khi job restart, processor có thể được tạo mới, Map walletBalances sẽ nạp lại từ đầu (tốn thời gian, OOM), hoặc nếu giữ bean cũ thì dữ liệu trong Map có thể đã lỗi thời (wallet_balances đã thay đổi giữa các lần chạy).
- **JdbcCursorItemReader / JpaPagingItemReader** là reader **stateless, restartable**: đọc từ database theo con trỏ/phân trang, lưu vị trí đọc (cursor/page) vào {{ExecutionContext}} của step. Khi restart, reader tiếp tục từ vị trí cũ thay vì đọc lại từ đầu. Đây là pattern chuẩn cho nguồn dữ liệu lớn thay vì nạp hết vào RAM.
- **Compensating transaction / Idempotency khi restart**: Spring Batch restart sẽ chạy lại các chunk đã commit (vì chunk transaction đã xong, không rollback được). Writer dùng {{ON CONFLICT ... DO UPDATE}} (upsert) giúp ghi lại an toàn (idempotent). NHƯNG nếu dữ liệu nguồn (file CSV) đã thay đổi giữa hai lần chạy, kết quả adjustment sẽ khác -> upsert sẽ ghi đè adjustment cũ. Cần **checksum file nguồn** hoặc **trạng thái đã xử lý file** để chặn chạy lại sai.
- **FlatFileItemReader.setStrict(false)**: mặc định {{strict=true}}, nếu file CSV thiếu cột so với tên đã khai báo ({{setNames}}) thì ném {{FlatFileParseException}}. {{setStrict(false)}} khiến cột thiếu được parse thành {{null}} (object) hoặc {{0}} (primitive) -> dòng độc lọt thẳng vào processor, tạo adjustment sai tiền mà không báo lỗi.
 
### Các vấn đề theo mức độ
 
| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Processor 7–20, 27 | Processor stateful: Map walletBalances nap 2.5M entry vao RAM luc bean tao; LocalDate.now() lay UTC container | **OOM**: Map 2.5M entry ~ 200-300 MB, cong entry object, heap pod 1-2 GB bi an. Restart job: processor tao moi -> nap lai Map (mat 5-10 phut), hoac giu bean cu -> du lieu balance cu (wallet_balances da thay doi). LocalDate.now() UTC -> nap so du ngay khac (lech 1 ngay o bien nua dem) |
| Blocker | application.yml 22–23 | Quartz cron "0 0 2 * * ?" timezone UTC -> chay 02:00 UTC = 09:00 Asia/Ho_Chi_Minh | Job chay **sau han khoa so 08:00** moi ngay. Ke toan khong co ket qua de khoa so, phai chay tay gap, sai so lieu hang ngay |
| Blocker | BatchConfig 47 | FlatFileItemReader.setStrict(false) | File CSV thieu cot (amount, currency, type) duoc parse thanh null/0 thay vi nem loi. Dong doc tao Adjustment voi expected = 0 hoac null -> **sai tien truc tiep**, khong co loi nao duoc ghi log/skip |
| Blocker | BatchConfig 29–30 | skipLimit(100) chi skip IllegalArgumentException | Loi that te tu reader (FlatFileParseException), processor (NullPointerException khi expected null), writer (DataIntegrityViolationException, ConstraintViolationException) **KHONG duoc skip** -> job FAILED ngay tai dong dau tien gap loi, 2.5M dong con lai khong duoc xu ly |
| Major | BatchConfig 23 | Chunk size 1000 | Mot transaction ghi 1000 adjustment. Loi o item 999 -> rollback 1000 item, retry 3 lan -> ghi lai 3000 item. Giu ket noi DB lau, lam cham cac chunk khac. De xuat 100-200. |
| Major | BatchConfig 69 | writer.setAssertUpdates(false) | Khong kiem tra so dong that su duoc insert/update. Neu ON CONFLICT khong khop (sai ten cot, sai kieu) thi writer luon tra ve 0 ma khong bao loi -> mat mac cac adjustment |
| Major | BatchConfig / PR Notes | Thieu compensating transaction / checksum file nguon khi restart | Restart job se chay lai cac chunk da commit (upsert ghi de). Neu file CSV core banking da duoc chinh sua giua chua (kiem tra lai so lieu) thi adjustment cu bi ghi de bang so moi -> **mat lich su dieu chinh goc**, khong the kiem toan |
| Minor | BatchConfig 14 | DailyJobTimestamper incrementer khong kiem tra ngay da chay | Neu job chay thanh cong ngay hom qua, lan chay tiep theo (manual trigger) se tao JobInstance moi voi timestamp moi -> chay lai ngay da xong. Nen kiem tra JobRepository da co instance cho ngay do chua |
| Minor | BatchConfig (listener omitted) | Khong co metric chunk (doc/ghi/skip/retry/thoi gian) | Khong the biet job dang chay den dau, toc do ra sao, co bi cham dan hay khong. Can Micrometer timer/counter cho tung chunk |
 
### Bản sửa đề xuất
 
~~~java
@Configuration
@EnableBatchProcessing
@RequiredArgsConstructor
public class BatchConfig {

    private final DataSource dataSource;
    private final PlatformTransactionManager txManager;
    private final JdbcTemplate jdbc;

    @Bean
    public Job reconciliationJob(JobRepository jobRepo, Step reconcileStep) {
        return new JobBuilder("reconciliationJob", jobRepo)
                .incrementer(new DailyJobTimestamper())
                .listener(jobCompletionListener())
                .preventRestart()                    // line 16: KHONG cho restart tu dong (se tu chay lai bang checksum)
                .start(reconcileStep)
                .build();
    }

    @Bean
    public Step reconcileStep(JobRepository jobRepo) {
        return new StepBuilder("reconcileStep", jobRepo)
                .<LedgerEntry, Adjustment>chunk(200, txManager)   // chunk 200: an toan hon, restart nhe
                .reader(ledgerReader(null))
                .processor(reconciliationProcessor())   // stateless processor
                .writer(adjustmentWriter())
                .faultTolerant()
                .skipLimit(1000)                        // tang skip limit len 1000 (0.04% cua 2.5M)
                .skip(Exception.class)                  // skip TAT CA exception tu reader/processor (tru cac loi fatal)
                .noSkip(OutOfMemoryError.class, StackOverflowError.class, InterruptedException.class)
                .retryLimit(3)
                .retry(TransientDataAccessException.class, DeadlockLoserDataAccessException.class)
                .listener(chunkMetricsListener())       // metric moi chunk
                .build();
    }

    @Bean
    @StepScope
    public FlatFileItemReader<LedgerEntry> ledgerReader(@Value("#{jobParameters['date']}") String dateStr) {
        var reader = new FlatFileItemReader<LedgerEntry>();
        reader.setResource(new FileSystemResource("/data/inbound/ledger_" + dateStr + ".csv"));
        reader.setLinesToSkip(1);
        reader.setStrict(true);   // BAT BUOC: thieu cot -> nem loi, duoc skip o tren
        reader.setLineMapper(new DefaultLineMapper<>() {{
            setLineTokenizer(new DelimitedLineTokenizer() {{
                setNames("wallet_id", "entry_date", "amount", "currency", "type");
                setStrict(true);   // tokenizer cung bat loi neu so cot khong khop
            }});
            setFieldSetMapper(new BeanWrapperFieldSetMapper<>() {{
                setTargetType(LedgerEntry.class);
                setConversionService(customConversionService());  // BigDecimal, LocalDate custom converter
            }});
        }});
        return reader;
    }

    @Bean
    public ReconciliationProcessor reconciliationProcessor() {
        // STATELESS: khong luu Map. Doc so du tu DB bang JdbcCursorItemReader (restartable)
        // Hoac: processor chi nhan LedgerEntry, tra Adjustment, khong co field giua cac lan goi
        return new ReconciliationProcessor(jdbc);   // tiêm JdbcTemplate, KHONG loadAllBalances
    }

    // Processor stateless: nhan JdbcTemplate, truy van so du tung dong (hoac cache nho @Cacheable)
    public static class ReconciliationProcessor implements ItemProcessor<LedgerEntry, Adjustment> {
        private final JdbcTemplate jdbc;
        public ReconciliationProcessor(JdbcTemplate jdbc) { this.jdbc = jdbc; }

        @Override
        public Adjustment process(LedgerEntry entry) {
            // Doc so du tu DB (co the them cache Caffeine 10k entry, TTL 5p de giam load DB)
            BigDecimal actual = jdbc.queryForObject(
                    "SELECT balance FROM wallet_balances WHERE wallet_id = ? AND entry_date = ?",
                    BigDecimal.class, entry.getWalletId(), entry.getEntryDate());
            if (actual == null) actual = BigDecimal.ZERO;
            BigDecimal expected = entry.getAmount();   // tu file CSV
            if (expected == null) { throw new IllegalArgumentException("CSV amount null wallet=" + entry.getWalletId()); }
            if (expected.compareTo(actual) != 0) {
                return new Adjustment(entry.getWalletId(), entry.getEntryDate(), expected, actual,
                        actual.subtract(expected));
            }
            return null;
        }
    }

    @Bean
    public JdbcBatchItemWriter<Adjustment> adjustmentWriter() {
        var writer = new JdbcBatchItemWriter<Adjustment>();
        writer.setDataSource(dataSource);
        writer.setSql("""
            INSERT INTO adjustments (wallet_id, entry_date, expected_amount, actual_amount, difference, status)
            VALUES (:walletId, :entryDate, :expectedAmount, :actualAmount, :difference, 'OPEN')
            ON CONFLICT (wallet_id, entry_date) DO UPDATE SET
                expected_amount = EXCLUDED.expected_amount,
                actual_amount = EXCLUDED.actual_amount,
                difference = EXCLUDED.difference,
                status = 'OPEN',
                updated_at = NOW()
            """);
        writer.setItemSqlParameterSourceProvider(new BeanPropertyItemSqlParameterSourceProvider<>());
        writer.setAssertUpdates(true);   // BAT BUOC: kiem tra so dong update
        return writer;
    }

    // Listener tinh metric moi chunk
    @Bean
    public ChunkListener chunkMetricsListener() {
        return new ChunkListener() {
            @Override public void beforeChunk(ChunkContext ctx) { /* ghi bat dau */ }
            @Override public void afterChunk(ChunkContext ctx) {
                var stats = ctx.getStepContext().getStepExecution().getSummaryStats();
                // ghi Micrometer: chunk.read.count, chunk.write.count, chunk.skip.count, chunk.duration
            }
            @Override public void afterChunkError(ChunkContext ctx) { /* ghi loi */ }
        };
    }

    // JobCompletionListener: kiem tra checksum file CSV truoc khi gui email thanh cong
    @Bean
    public JobExecutionListener jobCompletionListener() {
        return new JobExecutionListener() {
            @Override public void beforeJob(JobExecution jobExecution) { /* tinh checksum file, luu vao executionContext */ }
            @Override public void afterJob(JobExecution jobExecution) {
                if (jobExecution.getStatus() == BatchStatus.COMPLETED) {
                    // kiem tra checksum file hien tai vs checksum luc bat dau -> neu khac thi canh bao
                    guiEmailThongBao(jobExecution);
                }
            }
        };
    }
}
~~~
 
- **Processor stateless + JdbcCursorItemReader cho wallet_balances**: thay vì nạp 2.5M vào RAM, dùng {{JdbcCursorItemReader}} đọc {{wallet_balances}} theo cursor (restartable, lưu vị trí trong {{ExecutionContext}}) và join trong processor, HOẶC processor stateless truy vấn DB từng dòng (có cache Caffeine nhỏ 10k entry, TTL 5 phút). Cách này không OOM, restart ngay lập tức, dữ liệu luôn tươi.
- **Cron múi giờ Asia/Ho_Chi_Minh**: Quartz config {{timezone: Asia/Ho_Chi_Minh}} hoặc dùng {{@Scheduled(cron = "0 0 2 * * *", zone = "Asia/Ho_Chi_Minh")}} như lab trước. Job phải chạy xong trước 06:00 Việt Nam.
- **Reader strict=true**: bắt buộc file CSV đúng schema, thiếu cột -> ném exception -> được skip policy bắt và ghi vào skip log, không lọt thành dữ liệu sai.
- **Skip policy rộng**: {{skip(Exception.class)}} + {{noSkip(OOM, StackOverflow, Interrupted)}} -> tất cả lỗi dữ liệu (parse, null, constraint) đều được skip, chỉ lỗi.Fatal dừng job. Skip limit 1000 (0.04%) cho phép một lượng nhỏ dòng độc.
- **Chunk size 200**: nhỏ hơn, rollback/retry nhẹ, restart nhanh, giữ kết nối DB ngắn.
- **Writer assertUpdates(true)**: bắt exception nếu số dòng update = 0 (sai SQL, sai mapping).
- **Compensating / Checksum**: {{JobExecutionListener.beforeJob}} tính SHA-256 file CSV, lưu vào {{ExecutionContext}}. {{afterJob}} so sánh checksum hiện tại với lúc bắt đầu -> nếu khác, cảnh báo vận hành (file đã bị sửa giữa chừng). {{preventRestart()}} tắt restart tự động; chạy lại phải do vận hành kích hoạt sau khi kiểm tra checksum.
- **Metric chunk**: {{ChunkListener}} ghi {{chunk.read.count}}, {{chunk.write.count}}, {{chunk.skip.count}}, {{chunk.duration.seconds}} qua Micrometer. Alert khi {{chunk.duration}} tăng dần hoặc {{chunk.skip.count}} vọt.
 
### Test cần thêm trước khi approve
 
- **Test OOM**: mô phỏng processor stateful nạp 2.5M entry, assert heap > 1.5 GB (bắt lỗi). Chạy bản sửa processor stateless + JdbcCursorItemReader, assert heap ổn định < 300 MB.
- **Test múi giờ**: đặt container UTC, cấu hình Quartz timezone Asia/Ho_Chi_Minh, assert job chạy lúc 02:00 Việt Nam (09:00 UTC) chứ không phải 02:00 UTC.
- **Test strict reader**: file CSV thiếu cột amount, assert reader ném FlatFileParseException, skip policy bắt, dòng đó vào skip log, job tiếp tục chạy các dòng sau.
- **Test skip policy rộng**: inject các lỗi: parse error, NullPointerException, DataIntegrityViolationException, ConstraintViolationException; assert tất cả bị skip (không làm job FAILED), skip count tăng đúng, skip log ghi đầy đủ dòng lỗi.
- **Test restartability**: chạy job 100.000 dòng, kill giữa chừng (giả lập pod chết), restart job -> assert tiếp tục từ chunk cuối cùng đã commit (ExecutionContext lưu cursor), không đọc lại từ đầu, tổng adjustment đúng.
- **Test compensating checksum**: chạy job xong, sửa file CSV (thay đổi một amount), chạy lại job -> assert JobExecutionListener.afterJob phát hiện checksum khác và cảnh báo, không gửi email thành công lặng lẽ.
- **Test chunk metric**: bật Micrometer, chạy job 10.000 dòng, assert metric chunk.read.count = 10.000, chunk.write.count = số adjustment, chunk.skip.count = 0, chunk.duration ghi nhận.
- **Test writer assertUpdates**: sai tên cột trong SQL INSERT, assert writer ném exception, job FAILED, không lặng lẽ ghi 0 dòng.
 
### Cách viết comment review
 
- Blocker: "Processor stateful nạp 2.5M wallet_balances vao RAM (Map) -> OOM rat nhe, restart mat 5-10 phut nap lai, du lieu cu neu giu bean. Chuyen sang stateless processor + JdbcCursorItemReader (restartable) hoac truy van DB moi dong voi cache Caffeine nho."
- Blocker: "Quartz cron 02:00 UTC = 09:00 Viet Nam, qua han khoa so 08:00. Bat buoc cau hinh timezone Asia/Ho_Chi_Minh cho Quartz hoac dung @Scheduled voi zone."
- Blocker: "FlatFileItemReader.setStrict(false): thieu cot CSV parse thanh 0/null -> adjustment sai tien. Bat strict=true, de skip policy xu ly."
- Blocker: "skip chi bat IllegalArgumentException: loi that te (parse, null, constraint) khong duoc skip -> job die ngay. Mo rong skip(Exception.class) + noSkip(fatal), tang skipLimit 1000."
- Major: "Chunk 1000 qua lon -> rollback/retry nang, giu ket noi DB lau. Giam ve 200."
- Major: "writer.setAssertUpdates(false) -> khong biet co that su ghi bao nhieu dong. Bat assertUpdates(true)."
- Major: "Thieu checksum file nguon -> restart ghi de adjustment neu file CSV da doi. Them JobExecutionListener tinh checksum, preventRestart(), chi chay lai khi van hanh xac nhan."
- Khen phan lam tot (da dung Spring Batch dung kien truc: chunk, skip, retry, upsert, listener) va de nghi pair ve processor stateless vs stateful va strategie compensating transaction truoc khi sua.
 
> Senior tip: Spring Batch co 3 dieu luat song cho job tien: 1) **Processor PHAI stateless** - khong giu trang thai giua cac lan process, du lieu lon dung reader restartable (JdbcCursorItemReader/JpaPagingItemReader) de join. 2) **Skip phai bat duoc loi that te** - chi skip IllegalArgumentException la tu sat; mo rong skip(Exception) + noSkip(fatal). 3) **Restart phai co checksum nguon** - khong co checksum thi chay lai la mat lich su, khong kiem toan duoc. Mot lan minh review job Batch, dev de chunk 5000, skip chi IllegalArgumentException, processor stateful nap 1M dong -> OOM ngay dem dau, restart 3 lan deu die o chunk 2000 vi heap het. Tu do, checklist "stateless processor, skip rong, checksum nguon" la bat buoc moi PR Batch.`,
  rubric: [
    'Chi ra processor stateful nap 2.5M so du vao RAM -> OOM, restart cham, du lieu cu, de xuat stateless + JdbcCursorItemReader restartable',
    'Chi ra Quartz cron UTC 02:00 = 09:00 Viet Nam qua han khoa so 08:00, de xuat timezone Asia/Ho_Chi_Minh',
    'Chi ra FlatFileItemReader.setStrict(false) cho phep thieu cot CSV parse thanh 0/null -> sai tien, de xuat strict=true + skip policy rong',
    'Chi ra skip chi bat IllegalArgumentException -> loi parse/null/constraint khong skip, job die ngay, de xuat skip(Exception) + noSkip(fatal) + skipLimit 1000',
    'Chi ra chunk 1000 qua lon, writer khong assertUpdates, thieu checksum compensating transaction, de xuat chunk 200, assertUpdates, checksum + preventRestart',
    'De xuat test: OOM processor stateful vs stateless, mui gio Quartz, strict reader bat loi, skip policy bat tat ca loi du lieu, restartability tu ExecutionContext, checksum file nguon phat hien thay doi, chunk metric Micrometer, writer assertUpdates bat loi',
  ],
  tags: ['code-review', 'spring-batch', 'chunk', 'skip', 'retry', 'processor', 'stateless', 'jdbc-cursor-item-reader', 'restartability', 'compensating-transaction', 'checksum', 'flatfileitemreader', 'strict', 'timezone', 'quartz', 'micrometer', 'pull-request'],
},
{
  id: 'lab-review-018',
  category: 'review',
  title: 'PR "Gửi log sự kiện đơn hàng và mã truy cập đến hệ thống log tập trung"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Payments** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod sau load balancer). Một dev mid mở PR thêm tính năng gửi log sự kiện đơn hàng và thanh toán đến hệ thống log tập trung (ví dụ Splunk hoặc Datadog) qua một appender gửi HTTP, để đội vận hành dễ dàng truy vết khi khách khiếu nại. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; hệ thống xử lý khoảng 8.000 đơn hàng mỗi giờ cao điểm và log gửi ra bên ngoài chứa toàn bộ chi tiết đơn hàng.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (lộ dữ liệu khách, lộ mã bí mật) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-8102.md', lang: 'text', content: `PR #8102  perf(ops): send order & payment logs to central logging
Author: minh.tran   Reviewers: you, lead.hoang   Base: release/2027.01

## What
- OrderEventLogger: ghi toàn bộ đối tượng đơn hàng (JSON) ra log khi tạo đơn và khi thanh toán
- LogAppender: gửi log đến endpoint http://logs.example.com/ingest kèm API key
- application.yml: logging.level.com.example.payments = DEBUG

## Why
Dễ dàng truy vết đơn hàng khi khách khiếu nại, không cần truy vấn database.

## Notes
- Unit test pass (mock RestClient)
- Log gửi ra bên ngoài chứa tên khách, số điện thoại, email, số thẻ mask một phần, và mã Bearer token
- Chưa có quy trình kiểm tra dữ liệu nhạy cảm trước khi gửi log` },
    { name: 'OrderEventLogger.java', lang: 'java', content: `@Component
@RequiredArgsConstructor
public class OrderEventLogger {

    private final RestClient logClient;

    public void logOrderCreated(Order order) {                                    // line 8
        logClient.post().uri("/ingest").body(order).retrieve();                   // line 9: gui toan bo doi tuong don hang
    }

    public void logPayment(Payment payment, String authHeader) {                  // line 12
        log.info("PAYMENT event: {}", payment);                                   // line 13: gui toan bo thanh toan
        logClient.post().uri("/ingest")
                .header("Authorization", "Bearer " + authHeader)                  // line 15
                .body(payment)
                .retrieve();                                                      // line 17
    }

    public record Order(Long orderId, String customerName, String customerPhone, // line 19
                        String customerEmail, String maskedCard, BigDecimal amount) {}
    public record Payment(Long orderId, String customerName, String customerPhone,// line 22
                          String customerEmail, String cardNumber, BigDecimal amount) {}
}` },
    { name: 'LogAppenderConfig.java', lang: 'java', content: `@Configuration
public class LogAppenderConfig {

    @Value("\${logs.endpoint}")                                                    // line 5
    private String logsEndpoint;

    @Bean
    public RestClient logClient() {
        return RestClient.builder().baseUrl(logsEndpoint).build();                // line 10
    }
}` },
    { name: 'application.yml', lang: 'yaml', content: `logging:
  level:
    com.example.payments: DEBUG                                                   # line 3
logs:
  endpoint: http://logs.example.com/ingest                                        # line 5
  apiKey: "sk-live-9f2a7b4c1d8e"                                                  # line 6: API key ghi thang o day` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần log đơn hàng và thanh toán cho đúng (mask PII, không log mã bí mật/token, chọn endpoint nội bộ hoặc mask trước khi gửi, log level phù hợp) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: lộ PII (tên, số điện thoại, email, số thẻ) và lộ secret (API key, Bearer token) vào log tập trung mà nhiều người có quyền xem. Log level DEBUG ghi quá chi tiết, dễ chứa dữ liệu nhạy cảm.',
    'PII (thông tin nhận dạng cá nhân) là dữ liệu có thể dùng để xác định một người cụ thể (tên, số điện thoại, email, địa chỉ, số CCCD/CMND, số thẻ ngân hàng...). Secret là mã bí mật dùng để xác thực (API key, token, mật khẩu)...',
    'Log tập trung thường được nhiều đội xem (vận hành, bảo mật, phân tích). Một dòng log với số thẻ đầy đủ hoặc token xác thực giống như để sổ tiết kiệm công khai trên bàn công khai.',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: log gửi toàn bộ đối tượng đơn hàng và thanh toán chứa PII (tên, số điện thoại, email) và số thẻ ra hệ thống log bên ngoài; API key và Bearer token được ghi thẳng vào mã và gửi kèm mỗi log; log level DEBUG khiến mọi chi tiết nhạy cảm đều được ghi lại. Có 2 major: không có quy trình kiểm tra/mask dữ liệu trước khi gửi, và gửi log đồng bộ trong luồng xử lý chính làm chậm tạo đơn hàng. Không approve; đề xuất bản sửa mask PII, không log secret, log mẫu và xử lý bất đồng bộ.

### Giải thích thuật ngữ cho người mới

- **PII** (thông tin nhận dạng cá nhân) là mọi dữ liệu có thể dùng để biết một người là ai, ví dụ họ tên, số điện thoại, email, địa chỉ, số CCCD/CMND, số thẻ ngân hàng. Giống như thông tin trên giấy chứng minh thư — nếu bị lộ, kẻ xấu có thể mạo danh khách hàng.
- **Secret** (mã bí mật) là mã dùng để xác thực hoặc ủy quyền, ví dụ API key, Bearer token, mật khẩu. Giống như chìa khoá của kho — ai có chìa khoá thì vào được kho, nên không bao giờ ghi chìa khoá vào sổ công khai.
- **Log tập trung** (centralized logging) là hệ thống thu thập log từ nhiều ứng dụng vào một nơi (Splunk, Datadog, ELK...) để dễ dàng tìm kiếm và giám sát. Nhược điểm: nhiều người (vận hành, bảo mật, hỗ trợ) đều có thể xem log, nên dữ liệu nhạy cảm trong log bị lộ cho nhiều người hơn dữ liệu trong database.
- **Mask** (che giấu) là giữ lại một phần dữ liệu và che phần còn lại, ví dụ số thẻ 1234-5678-****-1234, số điện thoại 090****1234.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | OrderEventLogger 8–9 | Ghi toàn bộ đối tượng {{Order}} (chứa tên, số điện thoại, email, số thẻ đã mask một phần) ra log gửi bên ngoài | **Lộ PII**: log tập trung được nhiều người xem, tên và số điện thoại khách bị lộ |
| Blocker | OrderEventLogger 12–17 | Ghi Bearer token và API key vào log (dòng 15) và gửi kèm toàn bộ {{Payment}} chứa số thẻ | **Lộ secret**: ai xem log có thể lấy token gọi lại API thanh toán hoặc API key gửi log nhái dữ liệu |
| Blocker | application.yml 3 | logging.level = **DEBUG** cho toàn bộ gói com.example.payments | Mọi chi tiết nhạy cảm (tham số, đối tượng) đều được ghi, tăng nguy cơ lộ PII và secret |
| Major | OrderEventLogger 9, 17 | Gửi log **đồng bộ** trong luồng xử lý chính (tạo đơn, thanh toán) | Nếu hệ thống log ngoài chậm, luồng tạo đơn bị kẹt theo, p95 tạo đơn tăng |
| Major | PR-8102 | Không có quy trình kiểm tra/mask dữ liệu nhạy cảm trước khi gửi log | Mọi trường mới thêm vào đối tượng sẽ tự động được gửi ra ngoài, rò rỉ dữ liệu lặp đi lặp lại |

### Bản sửa đề xuất

~~~java
@Component
@RequiredArgsConstructor
public class OrderEventLogger {

    private final RestClient logClient;

    public void logOrderCreated(Order order) {
        LogPayload payload = new LogPayload(
                order.orderId(),
                maskPhone(order.customerPhone()),
                order.customerEmail(),
                order.amount(),
                "CREATED");
        logClient.post().uri("/ingest").body(payload).retrieve();
    }

    public void logPayment(Payment payment, String authHeader) {
        // KHONG ghi authHeader/token vao log; chi ghi ma don hang va trang thai
        logClient.post().uri("/ingest")
                .body(new LogPayload(payment.orderId(), null, null, payment.amount(), "PAYMENT"))
                .retrieve();
    }

    private String maskPhone(String phone) {
        if (phone == null || phone.length() < 4) return "****";
        return phone.substring(0, 2) + "****" + phone.substring(phone.length() - 2);
    }

    public record LogPayload(Long orderId, String customerPhone, String customerEmail,
                             BigDecimal amount, String event) {}
~~~

- Không log số thẻ đầy đủ, Bearer token, API key, mật khẩu. Số điện thoại và email chỉ hiển thị khi thật cần thiết và đã mask một phần.
- API key đọc từ biến môi trường / Vault (Spring Cloud Config hoặc AWS Secrets Manager), không ghi thẳng vào mã nguồn. Có thể dùng annotation @Value để tiêm apiKey vào RestClient như header riêng, không nhập vào nội dung log.
- Log level production đặt {{INFO}} hoặc {{WARN}}; {{DEBUG}} chỉ bật tạm thời khi cần gỡ lỗi và tắt ngay sau đó.
- Gửi log bất đồng bộ (ví dụ qua Kafka hoặc @Async) để hệ thống log ngoài chậm không làm chậm tạo đơn hàng; hoặc dùng logging sidecar của hệ thống nội bộ thay vì gọi HTTP ra ngoài công ty.
- Có quy trình đánh giá dữ liệu nhạy cảm: mỗi trường mới đưa vào log phải được đội bảo mật phê duyệt.

### Test cần thêm trước khi approve

- Test log đầu ra: kích hoạt tạo đơn và thanh toán, bắt nội dung log gửi đi; assert không chứa số thẻ đầy đủ, Bearer token, API key, tên và số điện thoại chưa mask.
- Test log level: tại production profile, assert không ghi level DEBUG cho các sự kiện đơn hàng/thanh toán.
- Test timeout: giả lập hệ thống log ngoài chậm 10 giây, assert tạo đơn hàng vẫn hoàn thành dưới 2 giây (không bị kẹt theo log).
- Test secret không hard-code: quét mã nguồn (truy tìm chuỗi "sk-", "Bearer", "apiKey" gán trực tiếp) không tìm thấy secret nằm trong mã.

### Cách viết comment review

- Blocker: "OrderEventLogger gửi toàn bộ đối tượng đơn hàng và thanh toán ra log ngoài, chứa PII (tên, số điện thoại, email) và số thẻ. Đề xuất chỉ gửi trường không nhạy cảm và đã mask như bản sửa."
- Blocker: "API key và Bearer token bị ghi vào log (dòng 15, application.yml dòng 6). Đề xuất đọc secret từ env/Vault, không ghi thẳng vào mã và không nhập vào log."
- Blocker: "logging.level = DEBUG cho gói thanh toán ghi mọi chi tiết nhạy cảm. Đề xuất dùng INFO/WARN ở production."
- Khen phần làm ý tưởng truy vết đơn hàng hữu ích và đề nghị pair 20 phút về chính sách dữ liệu nhạy cảm trước khi sửa tiếp.

> Senior tip: **Log là sổ sách công khai của hệ thống** — giả định mọi dòng log cuối cùng cũng có thể được một nhân viên hỗ trợ, hoặc một attacker nếu hệ thống log bị xâm nhập, xem. Quy tắc vàng: **không ghi PII đầy đủ, không ghi secret, không ghi số thẻ/khoản tiền nhạy cảm mà không mask, và xử lý log bên ngoài như một dịch vụ bên thứ ba không tin tưởng hoàn toàn**. Một lần mình xử lý sự cố: dev ghi toàn bộ response thanh toán (bao gồm mã thẻ và token xác thực) vào Splunk, team hỗ trợ 20 người đều xem được, và sau đó một tài khoản hỗ trợ bị đánh cắp -> attacker lấy được danh sách thẻ của hàng nghìn khách. Từ đó, "log ít, log an toàn, mask hết dữ liệu cá nhân" thành quy tắc bắt buộc cho mọi PR logging.`,
  rubric: [
    'Chỉ ra log toàn bộ đối tượng đơn hàng/thanh toán chứa PII (tên, số điện thoại, email) và số thẻ ra hệ thống log bên ngoài',
    'Chỉ ra API key và Bearer token được ghi vào log và gửi kèm, vi phạm bảo mật',
    'Chỉ ra logging.level = DEBUG gây ghi chi tiết nhạy cảm không kiểm soát',
    'Chỉ ra gửi log đồng bộ làm chậm luồng xử lý chính khi hệ thống log chậm/nghẽn',
    'Chỉ ra thiếu quy trình kiểm tra/mask dữ liệu nhạy cảm trước khi gửi log',
    'Đề xuất bản sửa: mask PII, không log secret, đọc secret từ env/Vault, log INFO/WARN, gửi log bất đồng bộ, có quy trình đánh giá trường mới',
    'Đề xuất test: kiểm tra nội dung log không chứa PII/secret, log level, timeout hệ thống log, quét secret hard-code',
  ],
  tags: ['code-review', 'logging', 'pii', 'secret-management', 'api-key', 'bearer-token', 'data-masking', 'centralized-logging', 'security', 'pull-request'],
},
{
  id: 'lab-review-019',
  category: 'review',
  title: 'PR "API đặt hàng công khai cho app mobile không có khóa idempotency"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Orders** của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 4 pod sau load balancer). Một dev mid mở PR thêm API công khai cho app mobile: POST /api/v1/orders nhận thông tin đơn hàng (sản phẩm, số lượng, địa chỉ giao hàng) và trả về mã đơn hàng. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release hôm nay; app mobile có khoảng 120.000 lượt kích hoạt mỗi tháng, cao điểm 9.9 dự kiến 2.000 đơn hàng mỗi phút, và mạng di động thường bị gián đoạn khiến ứng dụng tự động retry khi không nhận phản hồi.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (trừ tiền hai lần, tạo đơn trùng) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-8215.md', lang: 'text', content: `PR #8215  feat(order): add public order API for mobile app
Author: lan.tran   Reviewers: you, lead.pham   Base: release/2027.01

## What
- POST /api/v1/orders {productId, quantity, address, phone} tra ve ma don hang
- OrderService.createOrder(): kiem tra ton kho, tao don, goi dich vu thanh toán
- CI xanh: unit test toi uu voi 1 don hang

## Why
App mobile can dat hang, mang di mobile gap gian doan nen tu dong retry khi khong nhan phan hoi.

## Notes
- 120.000 luot khoi dong/thang, cao diem 9.9 du kien 2.000 don/phut
- Chua co khoa idempotency, chua test retry, chua test 2 request dong thoi` },
    { name: 'OrderController.java', lang: 'java', content: `@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping                                          // line 13
    public OrderResult create(@RequestBody OrderRequest req) {  // line 14
        return orderService.createOrder(req);             // line 15: khong co idempotency key
    }

    public record OrderRequest(Long productId, int quantity, String address, String phone) {}  // line 18
    public record OrderResult(Long orderId, String status) {}                                  // line 20
}` },
    { name: 'OrderService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orders;
    private final ProductRepository products;
    private final PaymentClient payment;

    @Transactional                                       // line 25
    public OrderResult createOrder(OrderRequest req) {  // line 26
        // Kiem tra ton kho (check-then-act)
        Product product = products.findById(req.productId()).orElseThrow(); // line 28
        if (product.getStock() < req.quantity()) {       // line 29
            throw new OutOfStockException();             // line 30
        }
        product.setStock(product.getStock() - req.quantity()); // line 31
        products.save(product);                          // line 32

        Order order = new Order(null, req.productId(), req.quantity(), req.address(), req.phone(), "PENDING");
        orders.save(order);                              // line 35

        payment.charge(order.getId(), product.getPrice().multiply(BigDecimal.valueOf(req.quantity()))); // line 37: tru tien
        return new OrderResult(order.getId(), "SUCCESS");
    }
}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại API đặt hàng cho đúng (idempotency key, tạo đơn atomic, xử lý thanh toán ngoài transaction/outbox, validate) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Thứ tự rủi ro: retry sau timeout tạo đơn trùng, trừ tiền hai lần; kiểm tra tồn kho không atomic bán quá hàng; gọi dịch vụ thanh toán trong transaction gây bất nhất dữ liệu.',
    'Idempotency (tính idempotent) là tính chất thao tác lặp lại nhiều lần cho kết quả giống như chỉ làm một lần. Ví dụ nhấn nút "Thanh toán" hai lần chỉ được trừ tiền một lần. Idempotency key là mã duy nhất do client sinh (UUID), gửi kèm request; server lưu key và nếu key đã xử lý thì trả kết quả cũ thay vì xử lý lại.',
    'Outbox (hộp thư đi) là mẫu thiết kế: lưu thông điệp cần gửi vào bảng trong database cùng transaction với dữ liệu chính, rồi một processus riêng đọc bảng và gửi. Đảm bảo thông điệp không bị mất nếu hệ thống bị gián đoạn.',
  ],
  answer: `**Tóm tắt:** PR có 2 blocker: POST /orders không có idempotency key nên client retry sau timeout tạo đơn trùng và trừ tiền hai lần; kiểm tra tồn kho bằng check-then-act (đọc số lượng rồi trừ) không atomic, hai request đồng thời có thể bán quá hàng. Có 2 major: gọi dịch vụ thanh toán bên trong transaction (nếu thành công đơn hàng nhưng dịch vụ trả lỗi, hoặc ngược lại, dẫn bất nhất dữ liệu) và không có cách cho client biết đơn đã tạo chưa khi retry. Không approve; đề xuất bản sửa dùng idempotency key, tạo đơn trong một transaction, xử lý thanh toán qua outbox hoặc sau commit.

### Giải thích thuật ngữ cho người mới

- **Idempotency** (tính idempotent) là tính chất của một thao tác: thực hiện nhiều lần cho kết quả giống như chỉ thực hiện một lần. Ví dụ đèn điện: nhấn nút bật nhiều lần den vẫn sáng, không sáng thêm nhiều lần. Trong API, idempotent có nghĩa là gọi lại cùng một request nhiều lần không gây hiệu ứng phụ khác.
- **Idempotency key** (mã idempotency) là mã duy nhất do ứng dụng client sinh (thường là UUID), gửi kèm mỗi request. Server lưu key đã xử lý; khi nhận lại request cùng key, server trả về kết quả cũ thay vì tạo đơn mới. Giống như số phiếu thu: nếu khách mang phiếu thu cũ về đổi hàng, nhân viên xem số phiếu đã biết đã xử lý rồi.
- **Check-then-act** (kiểm tra sau đó hành động) là mẫu code đọc dữ liệu, kiểm tra điều kiện, rồi thực hành thay đổi — nhưng giữa lúc đọc và lúc thay đổi có thể có request khác thay đổi dữ liệu, nên kết quả không chính xác. Giống như hai người cùng xem hàng chỉ còn một chiếc, hai người cùng mettere vào giỏ thì chỉ một người được mua.
- **Oversell** (bán quá hàng) là bán nhiều số lượng hơn hàng thực có trong kho, dẫn đến không đủ hàng giao cho khách.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | OrderController 14, OrderService 26 | POST /orders **không có idempotency key** | Client timeout rồi retry: tạo hai đơn cho cùng một mua hàng, **trừ tiền hai lần** |
| Blocker | OrderService 28–32 | Kiểm tra tồn kho **check-then-act**: đọc stock, sau đó trừ stock, không lock | Hai request đồng thời cùng đọc stock 10, cùng trừ 6 → **oversell**, số lượng âm hoặc bán quá 4 chiếc |
| Major | OrderService 35–37 | Gọi payment.charge **trong** transaction tạo đơn | Nếu thanh toán thành công nhưng transaction rollback (hoặc ngược lại), đơn hàng và tiền không khớp → **bất nhất dữ liệu**, khách khiếu nại |
| Major | OrderController 14–15 | Phản hồi chỉ chứa mã đơn, **không có cách tra cứu** cho client sau khi retry | Client không biết đơn trước đó đã tạo thành công hay chưa, dễ tạo đơn lặp đi lặp lại |
| Minor | OrderService 26 | Không validate số lượng > 0, số điện thoại, địa chỉ | Đơn hàng với dữ liệu rác vào database |

### Bản sửa đề xuất

~~~java
@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public OrderResult create(@RequestBody OrderRequest req,
                              @RequestHeader(value = "Idempotency-Key", required = false) String idemKey) {
        return orderService.createOrder(req, idemKey);
    }
    public record OrderRequest(Long productId, int quantity, String address, String phone) {}
    public record OrderResult(Long orderId, String status) {}
}

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orders;
    private final ProductRepository products;
    private final IdempotencyKeyRepository idempotencyKeys;
    private final PaymentOutbox outbox;

    @Transactional
    public OrderResult createOrder(OrderRequest req, String idemKey) {
        if (req.quantity() <= 0) throw new IllegalArgumentException("so luong phai duong");
        // 1. Kiem tra idempotency key: da xu ly chua?
        if (idemKey != null && idempotencyKeys.existsByKeyAndUserId(idemKey, currentUserId())) {
            return idempotencyKeys.findByKeyAndUserId(idemKey, currentUserId()).getResult();
        }
        // 2. Khoa hang hoa de tranh oversell (SELECT ... FOR UPDATE)
        Product product = products.findByIdForUpdate(req.productId()).orElseThrow();
        if (product.getStock() < req.quantity()) throw new OutOfStockException();
        product.setStock(product.getStock() - req.quantity());
        products.save(product);

        Order order = new Order(null, currentUserId(), req.productId(), req.quantity(), req.address(), req.phone(), "PENDING");
        orders.saveAndFlush(order);

        // 3. Luu vao outbox, worker sau commit goi payment (khong goi trong transaction)
        outbox.save(new PaymentOutbox(order.getId(), product.getPrice().multiply(BigDecimal.valueOf(req.quantity()))));

        if (idemKey != null) {
            idempotencyKeys.save(new IdempotencyKey(idemKey, currentUserId(), order.getId(), "SUCCESS"));
        }
        return new OrderResult(order.getId(), "SUCCESS");
    }
~~~

- Idempotency key bắt buộc (hoặc strongly khuyến khích) cho POST tạo đơn; header Idempotency-Key, giá trị là UUID do client sinh.
- Kiểm tra key đã xử lý và lưu key cùng tạo đơn trong **một transaction** → lần retry trả về kết quả cũ, không tạo đơn trùng.
- Tồn kho dùng {{SELECT ... FOR UPDATE}} (khoá pessimisitic) hoặc atomic {{UPDATE ... SET stock = stock - ? WHERE id = ? AND stock >= ?}} để tránh oversell.
- Gọi dịch vụ thanh toán qua outbox: lưu vào bảng trong cùng transaction, worker riêng đọc outbox và gọi payment sau commit. Nếu payment lỗi, worker retry sau; đơn hàng đã có và không bị mất.
- Validate input (số lượng > 0, số điện thoại, địa chỉ) và giới hạn số lượng đơn mỗi khách trong một khoảng thời gian để chống bot dò.

### Test cần thêm trước khi approve

- Test idempotency: gọi createOrder hai lần cùng idempotency key, assert chỉ tạo một đơn và trả cùng orderId.
- Test retry sau timeout: giả lập payment chậm, client retry, assert chỉ một đơn được trừ tiền.
- Test oversell: 50 thread cùng đặt 6 chiếc cho hàng chỉ còn 10, assert tổng đơn thành công <= 1 và stock không âm.
- Test outbox: payment worker lỗi lần đầu, assert worker retry và sau cùng gọi payment đúng một lần, đơn hàng vẫn PENDING cho đến khi xong.
- Test validate: số lượng 0 hoặc âm -> 400, số điện thoại sai định dạng -> 400.

### Cách viết comment review

- Blocker: "POST /orders không có idempotency key: client timeout rồi retry tạo đơn trùng, trừ tiền hai lần. Đề xuất header Idempotency-Key và bảng khóa đã xử lý như bản sửa."
- Blocker: "Kiểm tra tồn kho check-then-act không lock: hai request đồng thời bán quá hàng. Đề xuất SELECT ... FOR UPDATE hoặc atomic UPDATE như bản sửa."
- Major: "Gọi payment trong transaction tạo đơn gây bất nhất nếu một bên thành công một bên thất bại. Đề xuất outbox."
- Khen phần làm ý tưởng API công khai cho mobile rõ ràng và đề nghị pair 30 phút về mô hình idempotency trước khi sửa tiếp.

> Senior tip: **Mọi API tạo tài nguyên liên quan tiền (đơn hàng, chuyển tiền, nạp tiền) phải cho phép an toàn khi gọi lại.** Cách kiểm tra nhanh: giả định client gửi cùng một request hai lần vì mạng gián đoạn — hệ thống của bạn có tạo hai đơn, trừ hai lần tiền không? Nếu có, bạn cần idempotency key. Một lần mình xử lý sự cố app mobile retry sau timeout 30 giây: một sự cố mạng nhỏ khiến hàng nghìn khách bị đơn trùng và trừ tiền gấp hai, phục hồi mất ba ngày. Từ đó, "POST tạo tài nguyên bắt buộc idempotency key" thành quy tắc vàng của team.`,
  rubric: [
    'Chỉ ra POST /orders không có idempotency key nên client retry tạo đơn trùng, trừ tiền hai lần',
    'Chỉ ra kiểm tra tồn kho check-then-act không lock gây oversell (bán quá hàng)',
    'Chỉ ra gọi dịch vụ thanh toán trong transaction tạo đơn gây bất nhất dữ liệu',
    'Chỉ ra phản hồi không cho phép client tra cứu đơn đã tạo khi retry',
    'Chỉ ra thiếu validate input (số lượng, số điện thoại, địa chỉ)',
    'Đề xuất bản sửa: idempotency key, tạo đơn trong một transaction, SELECT ... FOR UPDATE/atomic UPDATE, outbox cho thanh toán, validate input',
    'Đề xuất test: idempotency cùng key tạo một đơn, retry sau timeout không trừ hai lần, oversell chặn được, outbox retry, validate 400',
  ],
  tags: ['code-review', 'idempotency', 'idempotency-key', 'api', 'order', 'oversell', 'check-then-act', 'transaction', 'outbox', 'validation', 'pull-request'],
},
{
  id: 'lab-review-020',
  category: 'review',
  title: 'PR "Thêm thư viện báo cáo PDF all-in-one vào order-service"',
  level: 'lead',
  scenario: `Bạn là Senior trong team **Platform** của một hệ thống đặt hàng trên mạng (Spring Boot 3.3, Java 21, PostgreSQL 15, 6 pod order-service sau load balancer). Một dev mid mở PR thêm tính năng xuất hóa đơn PDF cho đơn hàng: thêm thư viện "report-engine-all-1.0.jar" (một uber jar khoảng 40 MB, gộp sẵn iText 7, Apache FOP, Spring Boot 2.3 và Jackson 2.9) vào pom.xml của order-service. Thư viện này chỉ dùng để xuất hóa đơn đơn giản (mã đơn, tổng tiền, ngày giao dịch). CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; order-service chạy trên 6 pod và thời gian khởi động pod đã là vấn đề, các service dùng chung một artifact repository.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (xung đột thư viện khiến pod không khởi động, jar nặng làm chậm khởi động) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-8331.md', lang: 'text', content: `PR #8331  feat(order): add PDF invoice export via report-engine-all jar
Author: binh.le   Reviewers: you, lead.tran   Base: release/2027.01

## What
- Them thu vien report-engine-all-1.0.jar (uber jar 40 MB) vao pom.xml cua order-service
- InvoicePdfGenerator: xuat hoa don PDF don gian (ma don, tong tien, ngay)

## Why
Xuat hoa don PDF cho don hang.

## Notes
- Chi xuan hoa don don gian, khong can tat ca nang luc cua thu vien all-in-one
- Unit test pass (mock PDF generator)
- Order-service chay 6 pod, thoi gian khoi dong pod da la van de` },
    { name: 'pom.xml', lang: 'xml', content: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0">
    <dependencies>
        <dependency>
            <groupId>com.example.report</groupId>
            <artifactId>report-engine-all</artifactId>
            <version>1.0.0</version>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
            <version>3.3.0</version>
        </dependency>
    </dependencies>
</project>` },
    { name: 'InvoicePdfGenerator.java', lang: 'java', content: `@Component
public class InvoicePdfGenerator {

    private final ReportEngine reportEngine;

    public InvoicePdfGenerator(ReportEngine reportEngine) {
        this.reportEngine = reportEngine;
    }

    public byte[] generate(Long orderId) {
        // Dung report-engine-all-1.0.0 de xuat hoa don PDF
        return reportEngine.generateInvoice(orderId);
    }
}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần xuất hóa đơn PDF cho đúng (thư viện nhẹ hoặc microservice báo cáo, không uber jar, kiểm tra phụ thuộc tiếp cận) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Thứ tự rủi ro: xung đột phiên bản Spring/Jackson gây lỗi khởi động; jar 40 MB làm chậm cold start; chỉ xuất hóa đơn đơn giản không cần all-in-one; phụ thuộc tiếp cận kéo thư viện không cần, khó theo dõi bảo mật (CVE).',
    'Dependency (thư viện phụ thuộc) là thư viện mà code của dự án trực tiếp dùng. Phụ thuộc tiếp cận là thư viện mà thư viện bạn thêm lại dùng nữa (ví dụ thêm thư viện A, A lại cần B và C nên B và C cũng bị kéo vào). Uber jar (jar gộp) là tệp jar chứa nhiều thư viện đã trộn lại (shading), tiện nhưng dễ gây xung đột phiên bản nếu bên trong chứa phiên bản cũ của Spring hay Jackson đã có sẵn trong dự án.',
    'Cold start (khởi động lạnh) là thời gian từ lúc pod container bắt đầu chạy đến khi sẵn sàng nhận request. Jar lớn và nhiều thư viện làm pod khởi động chậm, ảnh hưởng khả năng scale và rolling deploy.',
  ],
  answer: `**Tóm tắt:** PR có 2 blocker: uber jar report-engine-all-1.0.jar gộp sẵn Spring Boot 2.3 và Jackson 2.9 gây xung đột classpath với Spring Boot 3.3 của order-service (lỗi khởi động, NoSuchMethodError/ClassNotFoundException); jar khoảng 40 MB làm tăng thời gian build, pull image và cold start pod trên 6 pod. Có 2 major: chỉ cần xuất hóa đơn đơn giản nên không cần thư viện all-in-one nặng, và không kiểm tra phụ thuộc tiếp cận dẫn đến nhiều thư viện không cần khó theo dõi bảo mật. Không approve; đề xuất dùng thư viện PDF nhẹ (hoặc microservice báo cáo riêng), không dùng uber jar, và kiểm tra toàn bộ phụ thuộc tiếp cận.

### Giải thích thuật ngữ cho người mới

- **Dependency** (thư viện phụ thuộc) là một thư viện bên ngoài mà code của dự án trực tiếp dùng, ví dụ Spring Boot, PostgreSQL driver.
- **Phụ thuộc tiếp cận** (transitive dependency) là thư viện mà một thư viện bạn thêm lại dùng nữa. Ví dụ bạn thêm thư viện A, thư viện A lại cần thư viện B và C, nên B và C cũng được kéo vào dự án tự động. Nhiều phụ thuộc tiếp cận làm dự án lớn, khó quản lý và dễ chứa phiên bản cũ có lỗ hổng bảo mật.
- **Uber jar / shaded jar** (jar gộp) là một tệp jar chứa nhiều thư viện đã được trộn vào một (shading). Tiện vì chỉ cần khai báo một jar, nhưng nguy hiểm nếu bên trong chứa một phiên bản cũ của Spring hoặc Jackson mà dự án của bạn đã dùng phiên bản mới — hai phiên bản cùng nằm trên classpath gây xung đột.
- **Xung đột classpath** (classpath conflict) là tình huống hai phiên bản khác nhau của cùng một thư viện cùng nằm trong classpath, JVM tải phiên bản sai -> lỗi NoSuchMethodError hoặc ClassNotFoundException khi chạy.
- **Cold start** (khởi động lạnh) là thời gian từ lúc pod container bắt đầu chạy đến khi sẵn sàng nhận request. Jar lớn và nhiều thư viện làm pod khởi động chậm, ảnh hưởng khả năng scale và rolling deploy.
- **CVE** (Common Vulnerabilities and Exposures) là mã đánh dấu lỗ hổng bảo mật công khai của thư viện. Các thư viện cũ trong uber jar thường chứa CVE chưa được vá.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | pom.xml | report-engine-all-1.0.jar gộp sẵn **Spring Boot 2.3 và Jackson 2.9** | Xung đột classpath với Spring Boot 3.3 của order-service -> **NoSuchMethodError/ClassNotFoundException**, pod không khởi động được |
| Blocker | pom.xml / InvoicePdfGenerator | Jar khoảng **40 MB** chỉ để xuất hóa đơn đơn giản | Thời gian build và pull image tăng, **cold start pod chậm** trên 6 pod, ảnh hưởng scaling |
| Major | pom.xml | Chỉ xuất hóa đơn đơn giản (mã đơn, tổng tiền, ngày) nhưng dùng thư viện **all-in-one** (iText + Apache FOP + Spring + Jackson) | Có thể thay bằng thư viện PDF nhẹ (ví dụ FreeMarker/Thymeleaf HTML sang PDF) hoặc microservice báo cáo riêng, gọn hơn và dễ bảo trì |
| Major | pom.xml | Không kiểm tra **phụ thuộc tiếp cận** | Kéo vào nhiều thư viện không cần, khó theo dõi phiên bản và CVE, nguy cơ bảo mật cao |
| Minor | PR-8331 | Không có tài liệu chọn thư viện và không benchmark cold start | Khó đánh giá quyết định sau này, không biết ảnh hưởng thực tế đến thời gian khởi động pod |

### Bản sửa đề xuất

- Thay uber jar bằng **thư viện PDF nhẹ** chuyên dụng (ví dụ iText core không shade, hoặc Apache PDFBox) khai báo rõ phiên bản, không gộp sẵn Spring/Jackson.
- Hoặc tốt hơn: xuất hóa đơn bằng **mẫu HTML (FreeMarker/Thymeleaf)** rồi gửi đến **microservice báo cáo riêng** (document service) xử lý PDF — order-service không cần dépend trực tiếp thư viện PDF nặng.
- Nếu vẫn dùng jar, phải **loại trừ (exclude)** mọi phụ thuộc tiếp cận về Spring Boot, Jackson, Hibernate khỏi report-engine để tránh xung đột.
- Chạy {{mvn dependency:tree}} để xem toàn bộ phụ thuộc tiếp cận, loại những phiên bản cũ, và thêm kiểm tra CVE (ví dụ OWASP Dependency-Check) vào CI.
- Để chỉ xuất hóa đơn đơn giản, viết một lớp InvoicePdfGenerator nhỏ gọn dùng trực tiếp thư viện PDF nh thay vì mượn toàn bộ năng lực của all-in-one jar.

### Test cần thêm trước khi approve

- Test khởi động: chạy order-service với thư viện mới, assert ứng dụng khởi động thành công không lỗi NoSuchMethodError/ClassNotFoundException.
- Test kích thước jar/image: assert Docker image của order-service không tăng quá mức cho phép (ví dụ < 100 MB) và thời gian cold start pod dưới ngưỡng đã định.
- Test dependency tree: chạy mvn dependency:tree, assert không có phiên bản Spring Boot 2.x hay Jackson 2.9 bị kéo vào từ report-engine.
- Test xuất hóa đơn: tạo đơn mẫu, gọi xuất PDF, assert file PDF có mã đơn, tổng tiền và ngày đúng.
- Test bảo mật: quét CVE trên dependencies mới, assert không có lỗ hổng nghiêm trọng (critical/high) chưa được phê duyệt.

### Cách viết comment review

- Blocker: "report-engine-all-1.0.jar gộp sẵn Spring Boot 2.3 và Jackson 2.9 sẽ xung đột với Spring Boot 3.3 của order-service, gây lỗi khởi động. Đề xuất bỏ uber jar, dùng thư viện PDF nhẹ khai báo rõ phiên bản như bản sửa."
- Blocker: "Jar 40 MB chỉ để xuất hóa đơn đơn giản làm chậm cold start pod trên 6 pod. Đề xuất dùng microservice báo cáo riêng hoặc thư viện nhẹ."
- Khen phần làm ý tưởng xuất hóa đơn PDF cần thiết và đề nghị pair 30 phút về quản lý phụ thuộc trước khi sửa tiếp.

> Senior tip: **Thêm một thư viện là quyết định một mối quan hệ dài hạn** — bạn sẽ duy trì, kiểm tra CVE và xử lý xung đột phiên bản trong tương lai. Mỗi lần thêm thư viện hãy hỏi: mình thực sự cần nó không? Có thể dùng gì có sẵn trong dự án hoặc viết gọn trong vài lớp? Một lần mình nhận thấy một nhóm thêm một uber jar "toàn năng" chỉ để xuất báo cáo Excel đơn giản; sau một năm, jar đó kéo theo Apache POI phiên bản cũ chứa CVE và xung đột với Spring mới, nhóm phải bỏ hai sprint chỉ để dọn dẹp phụ thuộc. Từ đó, "thư viện nhỏ, khai báo rõ, không uber jar trừ khi thực sự cần" thành quy tắc của team.`,
  rubric: [
    'Chỉ ra uber jar gộp sẵn Spring Boot 2.3 và Jackson 2.9 gây xung đột classpath với Spring Boot 3.3, pod không khởi động',
    'Chỉ ra jar 40 MB chỉ để xuất hóa đơn đơn giản làm chậm cold start pod trên 6 pod',
    'Chỉ ra chỉ cần xuất hóa đơn đơn giản nên không cần thư viện all-in-one, có thể dùng thư viện nhẹ hoặc microservice báo cáo',
    'Chỉ ra không kiểm tra phụ thuộc tiếp cận kéo thư viện không cần, khó theo dõi CVE/bảo mật',
    'Chỉ ra không có tài liệu chọn thư viện và benchmark cold start',
    'Đề xuất bản sửa: thư viện PDF nhẹ hoặc microservice báo cáo riêng, exclude phụ thuộc tiếp cận Spring/Jackson, mvn dependency:tree, kiểm tra CVE',
    'Đề xuất test: khởi động không lỗi, kích thước image/cold start, dependency tree không có Spring 2.x/Jackson 2.9, xuất hóa đơn đúng, quét CVE',
  ],
  tags: ['code-review', 'dependency', 'uber-jar', 'shaded-jar', 'transitive-dependency', 'classpath-conflict', 'cold-start', 'cve', 'maven', 'pdf', 'pull-request'],
},
{
  id: 'lab-review-021',
  category: 'review',
  title: 'PR "Đổi tên và xóa cột khách hàng trong một migration Flyway"',
  level: 'lead',
  scenario: `Bạn là Senior trong team **Accounts** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 4 pod sau load balancer). Một dev senior mở PR thay đổi cấu trúc bảng khách hàng: thêm một migration Flyway V2027.01.10__rename_customer_columns.sql đổi tên cột customer_phone thành phone, xóa cột legacy_address, và đặt cột phone thành NOT NULL. Đồng thời entity Customer được đổi tên trường và ghi @Column(nullable = false) trên cột phone. CI xanh (unit test chạy trên database staging nhỏ). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; hệ thống dùng rolling deploy 4 pod, không có downtime, và có một service khác (notification-service) vẫn đang đọc cột legacy_address.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (pod cũ bị lỗi khi cột đổi tên, migration thất bại khi có dữ liệu NULL) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-8442.md', lang: 'text', content: `PR #8442  refactor(accounts): rename customer_phone to phone and drop legacy_address
Author: an.le   Reviewers: you, lead.lan   Base: release/2027.01

## What
- V2027.01.10__rename_customer_columns.sql: RENAME COLUMN customer_phone TO phone, DROP COLUMN legacy_address, ALTER COLUMN phone SET NOT NULL
- Customer.java: đổi tên trường, @Column(name = "phone", nullable = false)

## Why
Chuẩn hoá tên cột khách hàng.

## Notes
- Rolling deploy 4 pod, không có downtime
- notification-service vẫn đang đọc cột legacy_address
- CI xanh: unit test chạy trên database staging nhỏ` },
    { name: 'V2027.01.10__rename_customer_columns.sql', lang: 'sql', content: `-- Flyway migration V2027.01.10
-- line 3
ALTER TABLE customers RENAME COLUMN customer_phone TO phone;  -- line 4
-- line 5
ALTER TABLE customers DROP COLUMN legacy_address;  -- line 6
-- line 7
ALTER TABLE customers ALTER COLUMN phone SET NOT NULL;  -- line 8
` },
    { name: 'Customer.java', lang: 'java', content: `@Entity
@Table(name = "customers")
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "phone", nullable = false, length = 20)  // line 13
    private String phone;  // line 14: doi ten tu customerPhone

    // getters/setters omitted
}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code (SQL line N / Java line N), vì sao sai, hậu quả trên production.',
    'Viết lại migration theo quy trình expand → migrate → contract an toàn cho zero-downtime rolling deploy 4 pod, và giải thích từng bước.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Thứ tự rủi ro: pod cũ bị lỗi sau khi cột đổi tên/xóa; SET NOT NULL thất bại nếu có dòng dữ liệu NULL; không có quy trình expand→migrate→contract; không thể rollback dữ liệu đã xóa.',
    'Backward-compatible (hữu ích với code cũ) là thay đổi cấu trúc database mà code cũ vẫn chạy được, ví dụ thêm cột mới cho phép NULL thay vì đổi tên hoặc xóa cột cũ ngay lập tức. Rolling deploy (triển khai luân phiên) là thay thế từng pod một thay vì tắt toàn bộ cụm cùng lúc, nên trong một khoảng thời gian pod cũ (code cũ) và pod mới (code mới) cùng chạy và cùng dùng database — database phải luôn phù hợp với cả hai phiên bản code.',
    'Expand → migrate → contract là mẫu thiết kế thay đổi schema an toàn: (1) expand thêm cấu trúc mới (cột mới cho phép NULL), (2) migrate sao chép dữ liệu và code ghi vào cả hai cấu trúc, (3) contract xóa cấu trúc cũ sau khi đảm bảo hết pod cũ. Mỗi bước triển khai riêng và có thể rollback.',
  ],
  answer: `**Tóm tắt:** PR có 2 blocker: đổi tên và xóa cột trong một migration Flyway cùng lúc với rolling deploy 4 pod — pod cũ chạy code cũ sẽ lỗi khi cột customer_phone/legacy_address không còn tồn tại; và SET NOT NULL trên cột phone có thể thất bại nếu có dòng dữ liệu NULL. Có 2 major: không có quy trình expand→migrate→contract (tất cả trong một migration, triển khai một lần) và không có kế hoạch rollback (DROP COLUMN không thể khôi phục dữ liệu). Không approve; đề xuất bản sửa theo quy trình expand-migrate-contract, deploy từng bước, kiểm tra NULL trước khi đặt NOT NULL, và có kế hoạch rollback.

### Giải thích thuật ngữ cho người mới

- **Backward-compatible** (hữu ích với code cũ / tương thích ngược) là thay đổi cấu trúc database mà code cũ vẫn chạy được mà không bị lỗi, ví dụ thêm cột mới cho phép NULL thay vì đổi tên hoặc xóa cột cũ ngay lập tức.
- **Rolling deploy** (triển khai luân phiên) là thay thế từng pod một thay vì tắt toàn bộ cụm cùng lúc. Trong một khoảng thời gian, pod cũ (code cũ) và pod mới (code mới) cùng chạy và cùng dùng database — nên database phải luôn phù hợp với cả hai versi code.
- **Migration** (di chuyển cấu trúc) là file SQL thay đổi bảng, cột, ràng buộc trong database (ví dụ Flyway quản lý các file này và chạy theo thứ tự).
- **NOT NULL** là ràng buộc cột không được để trống. ALTER COLUMN ... SET NOT NULL sẽ thất bại nếu bảng đang có dòng giá trị NULL trong cột đó.
- **Expand → migrate → contract** (mở rộng → di chuyển dữ liệu → thu hẹp) là mẫu thiết kế thay đổi schema an toàn: (1) expand thêm cấu trúc mới (cột mới cho phép NULL), (2) migrate sao chép dữ liệu và code ghi vào cả hai cấu trúc, (3) contract xóa cấu trúc cũ sau khi đảm bảo hết pod cũ. Mỗi bước triển khai riêng và có thể rollback.
- **Rollback** là khôi phục lại trạng thái trước khi thay đổi. DROP COLUMN xóa vĩnh viễn cột và dữ liệu, không thể khôi phục dữ liệu đó.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | V2027.01.10 4–6 | RENAME COLUMN + DROP COLUMN trong **một migration** cùng lúc với **rolling deploy** 4 pod | Pod cũ chạy code cũ vẫn tham chiếu cột {{customer_phone}} và {{legacy_address}} -> sau migration chạy, các pod chưa cập nhật bị lỗi **cột không tồn tại**, cụm bị ảnh hưởng trong lúc rolling |
| Blocker | V2027.01.10 8 | ALTER COLUMN phone SET NOT NULL **trước khi kiểm tra dữ liệu NULL** | Nếu có dòng customer_phone NULL, migration **thất bại**, hoặc code mới bắt buộc phone không NULL gây lỗi chèn dữ liệu |
| Major | V2027.01.10 | Không có quy trình **expand → migrate → contract**; tất cả trong một migration, triển khai một lần | Không thể triển khai từng bước, không an toàn cho zero-downtime, sự thay đổi schema và code bị chặt chẽ với nhau |
| Major | V2027.01.10 6 | DROP COLUMN legacy_address **không có kế hoạch rollback** | Dữ liệu cột cũ bị xóa vĩnh viễn, notification-service vẫn đọc cột này sẽ lỗi, không thể khôi phục nếu phát hiện sau |
| Minor | Customer.java | Thiếu COMMENT cho cột phone mới và không thông báo các service khác đang dùng legacy_address | Vận hành không biết cột mới dùng làm gì, dịch vụ khác bị ảnh hưởng không kèm thông báo |

### Bản sửa đề xuất

**Bước 1: Expand — thêm cột phone mới cho phép NULL (deploy trước code mới)**

~~~sql
-- V2027.01.10__expand_add_customer_phone.sql
ALTER TABLE customers ADD COLUMN phone VARCHAR(20);
COMMENT ON COLUMN customers.phone = 'So dien thoai khach hang, duoc chuyen tu customer_phone';
-- Cap nhat du lieu tu cu sang moi (batch nho de khong khoi dong trong migration)
UPDATE customers SET phone = customer_phone WHERE customer_phone IS NOT NULL;
~~~

- Deploy migration này trước code mới. Pod cũ vẫn dùng customer_phone, chạy bình thường vì cột mới cho phép NULL và code cũ không đọc/ghi cột này.

**Bước 2: Migrate — code ghi đôi + backfill**

~~~java
@Entity
@Table(name = "customers")
public class Customer {

    @Id
    private Long id;

    @Column(name = "customer_phone", length = 20)  // cu, van ghi
    private String customerPhone;

    @Column(name = "phone", length = 20)  // moi, cho phep NULL
    private String phone;

    // getters/setters
}
~~~

- Code mới ghi vào cả {{customer_phone}} (cho pod cũ đọc) và {{phone}} (cho pod mới đọc). Backfill dữ liệu cũ sang {{phone}} bằng job nhỏ, từng batch, kiểm tra NULL sau khi xong.

**Bước 3: Contract — đổi tên/xóa cột cũ sau khi hết pod cũ**

~~~sql
-- V2027.01.12__contract_rename_customer_phone.sql
-- Chay SAU KHI: (1) tat ca pod da deploy code moi, (2) kiem tra COUNT(*) FROM customers WHERE phone IS NULL = 0
ALTER TABLE customers ALTER COLUMN phone SET NOT NULL;
ALTER TABLE customers RENAME COLUMN customer_phone TO phone_old;  // an toan hon Drop ngay lap tuc
-- Sau khi chay binh thuong mot thoi gian, moi DROP COLUMN phone_old;
~~~

- Luôn kiểm tra không còn dòng NULL trước SET NOT NULL. Thay DROP COLUMN ngay bằng RENAME COLUMN cũ rồi mới DROP sau một thời gian an toàn, để có thể khôi phục nếu cần.
- Có kế hoạch rollback cho mỗi bước migration và thông báo các service khác (notification-service) trước khi xóa cột legacy_address.

### Test cần thêm trước khi approve

- Test migration trên staging bản sao production: chạy V2027.01.10 trên database có dữ liệu thật, assert pod cũ + pod mới cùng chạy được (insert/select) trong giai đoạn expand.
- Test rolling deploy: deploy migration expand, sau đó code mới, verify không pod nào bị lỗi cột không tồn tại trong quá trình rolling.
- Test SET NOT NULL: chèn một dòng có phone NULL trước migration, assert migration báo lỗi rõ ràng thay vì thất bại im lặng; sau khi backfill xong, migration SET NOT NULL thành công.
- Test rollback: rollback migration expand (DROP COLUMN phone) verify pod cũ không crash và dữ liệu customer_phone vẫn nguyên vẹn.
- Test service khác: notification-service vẫn đọc legacy_address trong giai đoạn expand/migrate, chỉ bị ảnh hưởng sau khi contract phase hoàn tất và đã được thông báo.

### Cách viết comment review

- Blocker: "Đổi tên và xóa cột trong một migration cùng rolling deploy 4 pod: pod cũ sẽ lỗi khi cột customer_phone/legacy_address biến mất. Đề xuất thêm cột mới nullable trước và triển khai từng bước như bản sửa."
- Blocker: "SET NOT NULL trên phone trước khi kiểm tra dữ liệu NULL có thể làm migration thất bại. Đề xuất kiểm tra COUNT(*) WHERE phone IS NULL = 0 trước."
- Major: "Không có quy trình expand→migrate→contract và không có kế hoạch rollback (DROP COLUMN không hồi dữ liệu). Đề xuất triển khai 3 migration riêng và tên cột cũ trước khi xóa."
- Khen phần làm ý tưởng chuẩn hóa tên cột cần thiết và đề nghị pair 45 phút về quy trình migration zero-downtime trước khi sửa tiếp.

> Senior tip: **Thay đổi schema trên hệ thống chạy 24/7 luôn đi theo quy trình expand → migrate → contract, không bao giờ đổi tên hoặc xóa cột trong cùng lúc với code mới deploy.** Một lần mình review migration đổi tên cột khách hàng trên 10 pod rolling deploy: pod đầu tiên cập nhật đã lỗi ngay vì cột cũ biến mất, cụm này phải Rollback hết và downtime 15 phút. Từ đó, "mỗi migration chỉ làm một việc nhỏ, deploy riêng, kiểm tra code cũ vẫn chạy sau migration" thành quy tắc bắt buộc của team.`,
  rubric: [
    'Chỉ ra RENAME COLUMN + DROP COLUMN trong một migration cùng rolling deploy 4 pod làm pod cũ lỗi cột không tồn tại',
    'Chỉ ra SET NOT NULL trước khi kiểm tra dữ liệu NULL có thể làm migration thất bại',
    'Chỉ ra không có quy trình expand→migrate→contract, tất cả trong một migration triển khai một lần',
    'Chỉ ra DROP COLUMN không có kế hoạch rollback, dữ liệu cột cũ bị xóa vĩnh viễn',
    'Chỉ ra thiếu COMMENT và thông báo các service khác (notification-service) đang dùng cột cũ',
    'Đề xuất bản sửa: 3 migration riêng (expand thêm cột nullable, migrate dual-write/backfill, contract SET NOT NULL + rename cũ rồi drop), kiểm tra NULL, có kế hoạch rollback',
    'Đề xuất test: migration trên staging bản sao production, rolling deploy pod cũ+mới, SET NOT NULL kiểm tra NULL, rollback migration, service khác đọc cột cũ',
  ],
  tags: ['code-review', 'flyway', 'migration', 'postgresql', 'zero-downtime', 'rolling-deploy', 'expand-migrate-contract', 'not-null', 'rollback', 'backward-compatible', 'pull-request'],
},
{
  id: 'lab-review-022',
  category: 'review',
  title: 'PR "Thêm cache Redis cho trang chi tiết sản phẩm"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Storefront** của một sàn bán thời trang trực tuyến (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7, 3 pod sau load balancer). Trang chi tiết sản phẩm phục vụ cả app mobile và web, có nội dung hai ngôn ngữ tiếng Việt và tiếng Anh, giá thay đổi nhiều lần mỗi ngày trong đợt khuyến mãi. Một dev mid mở PR thêm **cache Redis** bằng Spring Cache cho hàm lấy chi tiết sản phẩm. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; trang sản phẩm đón khoảng 8.000 request mỗi phút vào giờ cao điểm, catalog khoảng 42.000 sản phẩm.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (khách nhìn thấy sai ngôn ngữ/sai giá, lỗi 500 khi đọc cache) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-8521.md', lang: 'text', content: `PR #8521  perf(storefront): add Redis cache for product detail page
Author: tuan.le   Reviewers: you, lead.minh   Base: release/2027.01

## What
- ProductService.getProduct(productId, locale): lấy chi tiết sản phẩm có cache Redis
- @Cacheable(value = "product", key = "#productId") trên method loadProductInternal()
- ProductService.updatePrice(): cập nhật giá trong PostgreSQL
- application.yml: spring.cache.type=redis

## Why
- Trang chi tiết sản phẩm p95 = 480 ms, phần lớn thời gian truy vấn PostgreSQL.
- Lượt truy cập ~8.000 request/phút giờ cao điểm; catalog ~42.000 sản phẩm.
- Giá thay đổi nhiều lần trong ngày trong đợt khuyến mãi.

## Notes
- CI xanh: unit test mock repository, gọi getProduct() 1 lần, assert đúng sản phẩm.
- Test tay bằng Postman (1 user, tiếng Việt): phản hồi nhanh hơn.
- Chưa có số liệu hit rate; chưa test với locale tiếng Anh; chưa test đợt cao điểm.` },
    { name: 'ProductService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository products;          // Spring Data JPA

    public Product getProduct(Long productId, Locale locale) {          // line 10
        return loadProductInternal(productId);                                // line 11
    }

    @Cacheable(value = "product", key = "#productId")                   // line 14
    private Product loadProductInternal(Long productId) {                     // line 15
        Product product = products.findById(productId)                  // line 16
                .orElseThrow(() -> new ProductNotFoundException(productId));
        String lang = LocaleContextHolder.getLocale().toLanguageTag();  // line 18
        product.getTranslations().forEach(t -> {                        // line 19
            if (t.getLocale().equals(lang)) {                           // line 20
                product.setDisplayName(t.getName());                    // line 21
            }
        });
        return product;                                                 // line 24
    }

    @Cacheable(value = "product", key = "#productId")                   // line 27
    public Product getProductById(Long productId) {                     // line 28
        return products.findById(productId)                             // line 29
                .orElseThrow(() -> new ProductNotFoundException(productId));
    }

    @Transactional                                                       // line 33
    public Product updatePrice(Long productId, BigDecimal newPrice) {   // line 34
        Product product = products.findById(productId)                  // line 35
                .orElseThrow(() -> new ProductNotFoundException(productId));
        if (newPrice.signum() <= 0) {                                   // line 37
            throw new IllegalArgumentException("price must be positive");
        }
        product.setPrice(newPrice);                                     // line 40
        return products.save(product);                                  // line 41
        // không có dòng nào xóa/đổi cache "product" ở đây             // line 42
    }
}

// Controller trả thẳng entity Product về client (không dùng DTO):    // line 51
//   @GetMapping("/{id}") Product detail(@PathVariable Long id,
//          @RequestParam Locale locale) {
//       return service.getProduct(id, locale);                        // line 54
//   }` },
    { name: 'Product.java', lang: 'java', content: `@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)    // line 7
    private Long id;

    private String sku;                                    // line 10
    private BigDecimal price;
    private String currency;
    private String displayName;                            // ten da dich, gan o service

    @ManyToOne(fetch = FetchType.LAZY)                     // line 15
    private Category category;

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY, cascade = CascadeType.ALL)  // line 18
    private List<ProductTranslation> translations = new ArrayList<>();

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY)   // line 21
    private List<Review> reviews = new ArrayList<>();

    // getters/setters omited o day de ngan gon
    public Long getId() { return id; }                     // line 25
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public List<ProductTranslation> getTranslations() { return translations; }
    public Category getCategory() { return category; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
}

@Entity
@Table(name = "categories")
class Category {                                           // line 36
    @Id private Long id;
    private String name;

    @OneToMany(mappedBy = "category", fetch = FetchType.LAZY)  // line 40
    private List<Product> products = new ArrayList<>();        // vong lap: Product -> Category -> products -> Product
}

@Entity
@Table(name = "product_translations")
class ProductTranslation {                                 // line 45
    @Id private Long id;
    private String locale;                                 // "vi-VN", "en-US"
    private String name;
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)                     // line 51
    private Product product;                               // vong lap: Product -> translations -> product
}` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  cache:
    type: redis                        # line 4
    redis:
      use-key-prefix: true             # line 6
      # time-to-live chua cau hinh     # line 7
      cache-null-values: true          # line 8
  data:
    redis:
      host: redis.internal             # line 11
      port: 6379
      timeout: 2000ms                  # line 13
  datasource:
    url: jdbc:postgresql://postgres:5432/catalog
    username: catalog_user
    password: \${DB_PASSWORD}          # line 17

logging:
  level:
    org.springframework.cache: DEBUG   # line 21

server:
  port: 8080
  shutdown: graceful

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  endpoint:
    health:
      show-details: when-authorized` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần cache cho trang sản phẩm cho đúng (hiệu lực của @Cacheable, khoá cache theo ngôn ngữ, DTO thay vì entity, thời gian sống TTL, xoá cache khi đổi giá) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: người dùng nhìn thấy sai dữ liệu (sai ngôn ngữ, sai giá) → lỗi khi serialize → cache không bao giờ có hiệu lực. @Cacheable đặt trên method private và lời gọi loadProductInternal() từ getProduct() trong cùng class có đi qua proxy Spring không?',
    'Khoá cache hiện tại chỉ gồm productId, còn dữ liệu nào khác phụ thuộc vào tham số nào nữa (locale)? Khi đọc entity từ Redis thì Hibernate session còn mở không, còn truy cập được quan hệ LAZY không? Jackson đi vòng Product → Category → products → Product thì sao?',
    'Giá đổi ở updatePrice() thì ai xoá bản sao cũ trong Redis? application.yml chưa đặt time-to-live nghĩa là mục cache sống bao lâu? Redis tạm thời down thì trang sản phẩm trả lỗi hay vẫn đọc được PostgreSQL?',
  ],
  answer: `**Tóm tắt:** PR có 5 blocker: @Cacheable không có hiệu lực (method private + self-invocation), khoá cache thiếu locale nên người dùng tiếng Việt có thể nhận bản tiếng Anh, cache thẳng entity JPA có quan hệ LAZY nên đọc từ Redis dễ ném LazyInitializationException, Jackson serialize vòng lặp Product ↔ Category/Translation dễ StackOverflowError, và đổi giá mà không xoá cache nên khách thấy giá cũ vô thời hạn. Thêm 2 major: không đặt TTL trong cấu hình và không có phương án dự phòng khi Redis down. Không approve; đề xuất bản sửa dùng DTO và test tích hợp cụ thể.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ProductService 14–17 | @Cacheable trên method **private** và được gọi từ getProduct() trong cùng class (self-invocation): lời gọi không qua proxy Spring nên annotation bị bỏ qua | Cache không bao giờ hoạt động: mỗi request vẫn đánh PostgreSQL, PR không đạt mục tiêu hiệu năng; test mock không bắt được vì mock đi đường khác |
| Blocker | ProductService 14, 27 | Khoá cache chỉ là productId, **thiếu locale** trong khi tên sản phẩm phụ thuộc ngôn ngữ đang chọn | Người dùng mở trang tiếng Anh trước thì bản tiếng Anh được cache; người dùng tiếng Việt vào sau nhận tên tiếng Anh (và ngược lại) — sai dữ liệu hiển thị hàng loạt |
| Blocker | Product.java 15, 18, 21 | Cache thẳng entity JPA có quan hệ LAZY (category, translations, reviews): khi đọc lại từ Redis, không còn Hibernate session đang mở | Truy cập quan hệ LAZY ngoài session ném LazyInitializationException: trang sản phẩm trả lỗi 500 dù dữ liệu trong PostgreSQL hoàn toàn bình thường |
| Blocker | Product.java 18–21, 40, 51 | Quan hệ hai chiều Product → Category → products → Product và Product → translations → product, không có @JsonIgnore hay DTO | Jackson serialize vòng lặp vô hạn cho đến StackOverflowError; request tốn CPU, bộ nhớ phình nhanh, pod có thể bị giết khi nhiều request cùng lúc |
| Blocker | ProductService 33–42 | updatePrice() đổi giá trong PostgreSQL nhưng **không xoá cache** (thiếu @CacheEvict hoặc xoá thủ công) | Khách tiếp tục thấy giá cũ sau khuyến mãi: đơn hàng theo giá cũ, tranh chấp và thiệt hại tiền trực tiếp |
| Major | application.yml 7 | Chưa đặt spring.cache.redis.time-to-live: mục cache **không bao giờ hết hạn** | Ngay cả khi có nơi xoá sót, dữ liệu cũ sống mãi; bộ nhớ Redis phình theo số sản phẩm, và sai lệch kéo dài không có điểm dừng |
| Major | application.yml (thiếu) | Không cấu hình CacheErrorHandler/fallback: Redis tạm thời down hoặc timeout | Lỗi cache lan thành lỗi trang: người dùng nhận 500 trong khi PostgreSQL vẫn khoẻ — cache lẽ ra phải là lớp đệm vô hình, hỏng thì bỏ qua và đọc trực tiếp DB |
| Minor | ProductService 19–24 | Service **sửa trực tiếp entity** (setDisplayName) rồi trả/thêm vào cache | Entity bị thay đổi cấu trúc tuỳ ngữ cảnh ngôn ngữ; caller sửa danh sách translations sẽ làm bẩn dữ liệu dùng chung — DTO bất biến (record) sẽ tránh được |

### Bản sửa đề xuất

~~~java
public record ProductView(Long id, String name, BigDecimal price, String currency, String locale, String categoryName) {}
@Service @RequiredArgsConstructor
public class ProductService {
    private final ProductRepository products;
    private final CacheManager cacheManager;
    @Cacheable(value = "product", key = "'p:' + #locale.toLanguageTag() + ':' + #productId")
    public ProductView getProduct(Long productId, Locale locale) {
        Product p = products.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException(productId));
        String name = p.getTranslations().stream()
                .filter(t -> t.getLocale().equals(locale.toLanguageTag()))
                .map(ProductTranslation::getName)
                .findFirst().orElse(p.getSku());
        return new ProductView(p.getId(), name, p.getPrice(), p.getCurrency(), locale.toLanguageTag(), p.getCategory().getName());
    }
    @Transactional
    public ProductView updatePrice(Long productId, BigDecimal newPrice, Locale locale) {
        Product p = products.findById(productId).orElseThrow();
        p.setPrice(newPrice);
        products.save(p);
        var cache = cacheManager.getCache("product");
        List.of(Locale.forLanguageTag("vi-VN"), Locale.forLanguageTag("en-US"))
                .forEach(l -> cache.evict("p:" + l.toLanguageTag() + ":" + productId));
        return getProduct(productId, locale);
    }
}
~~~

- @Cacheable đặt trên method **public** của bean được gọi từ bên ngoài (đi qua proxy). Nếu buộc phải gọi nội bộ, tách method cache sang bean khác hoặc tự tiêm proxy của chính mình — cách gọn nhất là method public như trên và controller gọi thẳng method đó.
- Khoá cache phải chứa **mọi tham số làm thay đổi kết quả**: productId cộng locale. Thiếu một tham số là hai người dùng khác nhau dùng chung một bản sao.
- Cache DTO (record bất biến, không quan hệ hai chiều, không LAZY) thay vì entity: DTO serialize an toàn bằng Jackson, đọc từ Redis không cần Hibernate session, và caller không sửa được dữ liệu trong cache.
- Thêm bean RedisCacheManager đặt time-to-live, ví dụ 10 phút cho giá sản phẩm: cấu hình bằng defaultCacheConfig().entryTtl(Duration.ofMinutes(10)) kèm bộ serialize Jackson cho DTO. TTL là chốt an toàn cuối: kể cả quên xoá ở một đường ghi nào đó, dữ liệu cũ cũng tự hết hạn.
- updatePrice() phải **evict mọi biến thể ngôn ngữ** của sản phẩm đó sau khi lưu DB (vòng lặp các locale đang hỗ trợ ở trên), hoặc đơn giản hơn là xoá toàn bộ cache product khi đổi giá hàng loạt. Thứ tự đúng là lưu DB trước, xoá cache sau; các request tiếp theo sẽ nạp giá mới.
- Đăng ký CacheErrorHandler bỏ qua lỗi Redis (log cảnh báo rồi đọc trực tiếp PostgreSQL) để cache hỏng không làm sập trang.

### Test cần thêm trước khi approve

- **Integration test với Redis thật (Testcontainers)**: gọi getProduct() hai lần cùng productId và locale, đếm số lần repository bị gọi — phải đúng 1 lần ở lần đầu, lần hai lấy từ cache. Test này bắt được lỗi private/self-invocation mà unit test mock không bắt được.
- **Test locale**: gọi với Locale vi-VN rồi en-US cho cùng sản phẩm, assert hai tên khác nhau và repository bị gọi 2 lần (hai khoá cache khác nhau).
- **Test đổi giá**: cache giá cũ, gọi updatePrice(), gọi lại getProduct() — phải thấy giá mới, không phải giá cũ.
- **Test serialize**: serialize DTO bằng đúng cấu hình Jackson của Redis và đọc lại, assert không StackOverflowError và không LazyInitializationException.
- **Test TTL**: đặt TTL ngắn (1 giây) trong test, chờ hết hạn, assert lần gọi tiếp theo đọc lại từ DB.
- **Test Redis down**: dừng Redis tạm thời, assert getProduct() vẫn trả dữ liệu đúng từ PostgreSQL (chậm hơn nhưng không lỗi 500).

### Cách viết comment review

- Blocker: "loadProductInternal() là private và được getProduct() gọi cùng class nên @Cacheable không qua proxy, cache không bao giờ chạy. Đặt @Cacheable trên method public getProduct() như bản sửa attached."
- Blocker: "Key hiện tại chỉ có productId, thiếu locale: user en vào trước thì user vi nhận tên tiếng Anh. Đề xuất key gồm locale như bản sửa."
- Blocker: "Cache entity có quan hệ LAZY và vòng lặp hai chiều: đọc từ Redis không còn session, Jackson đi vòng Product → Category → products. Đề xuất cache DTO record phẳng như bản sửa."
- Blocker: "updatePrice() không evict cache nên khách thấy giá cũ vô thời hạn. Thêm evict mọi locale sau khi lưu DB (đã có mẫu code)."
- Major: "application.yml chưa đặt time-to-live nên mục cache không hết hạn. Thêm bean RedisCacheManager với entryTtl khoảng 10 phút."
- Khen phần làm tốt (validate giá dương, tách method rõ ràng) và đề nghị pair 20 phút về cơ chế proxy của Spring Cache trước khi sửa tiếp.

> Senior tip: Khi review bất kỳ PR nào gắn @Cacheable, mình kiểm tra 4 điểm theo thứ tự: annotation có qua proxy không (method public, không self-invocation), khoá có đủ mọi tham số ảnh hưởng kết quả không, giá trị cache là DTO phẳng hay entity dính LAZY/vòng lặp, và đường ghi có evict kèm TTL làm chốt an toàn không. Phần lớn sự cố cache trên production mình xử lý (sai ngôn ngữ, sai giá, lỗi 500 lúc nửa đêm) đều nằm trong một trong bốn điểm này — và unit test mock repository hầu như không bắt được điểm nào.`,
  rubric: [
    'Chỉ ra @Cacheable không có hiệu lực vì method private và self-invocation (gọi loadProductInternal trong cùng class), đề xuất đặt trên method public đi qua proxy',
    'Chỉ ra khoá cache thiếu locale nên người dùng các ngôn ngữ nhận nhầm bản dịch của nhau, đề xuất key gồm locale',
    'Chỉ ra cache entity JPA có quan hệ LAZY nên đọc từ Redis ném LazyInitializationException, đề xuất cache DTO record thay vì entity',
    'Chỉ ra serialize Jackson vòng lặp Product ↔ Category/Translation gây StackOverflowError',
    'Chỉ ra updatePrice không evict cache nên khách thấy giá cũ, đề xuất evict mọi locale sau khi lưu DB',
    'Chỉ ra thiếu TTL trong cấu hình Redis cache nên dữ liệu cũ sống vô thời hạn, đề xuất đặt time-to-live',
    'Đề xuất test tích hợp với Redis thật: hit cache, cách ly locale, đổi giá, TTL, Redis down vẫn đọc được từ DB',
  ],
  tags: ['code-review', 'redis', 'spring-cache', 'cacheable', 'self-invocation', 'proxy', 'locale', 'jpa', 'lazy-initialization', 'jackson', 'serialization', 'ttl', 'cache-eviction', 'dto', 'pull-request'],
},
{
  id: 'lab-review-023',
  category: 'review',
  title: 'PR "Job đối soát cuối ngày bằng @Scheduled"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Thẻ tín dụng** của một công ty thanh toán (Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod sau load balancer, container chạy múi giờ mặc định UTC). Mỗi đêm lúc 1 giờ, hệ thống cần đối soát sổ cái giao dịch thẻ nội bộ với file thoát nạp của ngân hàng đối tác (acquirer) của ngày hôm trước: dòng nào khớp thì thôi, dòng nào lệch thì tạo bút toán điều chỉnh cho kế toán xử lý trước khi khoá sổ lúc 8:00 sáng. Dữ liệu đầu vào gồm sổ cái giao dịch thẻ trong PostgreSQL và file thoát nạp được nạp bởi một job nhập liệu chạy từ 0:30 đến khoảng 1:20; riêng ngân hàng đối tác còn gửi bổ sung một số giao dịch muộn vào khoảng 3:00 sáng hôm sau. Một dev mid mở PR thêm job này bằng @Scheduled. CI xanh (unit test pass với vài dòng dữ liệu mẫu). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; bảng sổ cái hiện có khoảng 2 triệu dòng, job chạy thực tế ước tính 40 phút.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (sai tiền, chạy trùng, sập bộ nhớ) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7219.md', lang: 'text', content: `PR #7219  feat(card): add daily reconciliation job with @Scheduled
Author: hieu.pham   Reviewers: you, lead.lan   Base: release/2026.12

## What
- ReconciliationJob.runDailyReconciliation(): chạy 01:00 hàng ngày, đối soát số dư ví với sổ cái giao dịch thẻ
- @Transactional bao toàn bộ job để đảm bảo "all or nothing"
- findAll() nạp toàn bộ card_transactions (khoảng 2 triệu dòng) vào bộ nhớ, đối chiếu trong RAM
- Bất khớp thì tạo bút toán điều chỉnh qua ReconciliationService
- Ghi ReconciliationRun trạng thái DONE kèm số dòng khớp/lech

## Why
- Ke toan cần kết quả đối soát trước 08:00 sáng để khoá sổ cuối ngày.
- Bang card_transactions hien co ~2.000.000 dong, tang ~120.000 dong/ngay.
- Uoc tinh job chay ~40 phut tren staging.

## Notes
- CI xanh: unit test voi 10 dong mau, mock repository.
- Da test local 1 pod: chay dung, so lieu khop.
- Chua them thu vien khoa phan dat; chua cau hinh mui gio.` },
    { name: 'ReconciliationJob.java', lang: 'java', content: `@Component
@RequiredArgsConstructor
public class ReconciliationJob {

    private static final Logger log = LoggerFactory.getLogger(ReconciliationJob.class);

    private final TransactionRepository transactions;
    private final CardBalanceRepository cardBalances;
    private final ReconciliationService reconciliationService;
    private final ReconciliationRunRepository runs;

    @Scheduled(cron = "0 0 1 * * *")                              // line 15
    @Transactional                                                 // line 16
    public void runDailyReconciliation() {                         // line 17
        LocalDate date = LocalDateTime.now().toLocalDate();        // line 18
        log.info("Bat dau doi soat {}", date);                     // line 19
        long start = System.currentTimeMillis();
        try {
            List<CardTransaction> entries = transactions.findAll();   // line 23
            Map<Long, CardTransaction> byCard = new HashMap<>();     // line 24
            for (CardTransaction e : entries) {                        // line 25
                byCard.put(e.getCardId(), e);
            }
            List<CardBalance> balances = cardBalances.findByDate(date);  // line 29
            int matched = 0;
            int mismatched = 0;
            for (CardBalance balance : balances) {               // line 32
                CardTransaction entry = byCard.get(balance.getCardId());
                if (entry == null) {
                    reconciliationService.createAdjustment(balance, null);   // line 35
                    mismatched++;
                } else if (entry.getAmount().equals(balance.getAmount())) {  // line 37
                    matched++;
                } else {
                    reconciliationService.createAdjustment(balance, entry);  // line 40
                    mismatched++;
                }
            }
            runs.save(new ReconciliationRun(date, "DONE", matched, mismatched));  // line 44
            log.info("Hoan tat {} matched={} mismatched={} elapsedMs={}",   // line 45
                    date, matched, mismatched, System.currentTimeMillis() - start);
        } catch (Exception ex) {                                   // line 47
            log.info("Doi soat that bai: {}", ex.getMessage());  // line 48
        }
    }
}` },
    { name: 'ReconciliationService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ReconciliationService {

    private final AdjustmentRepository adjustments;

    public void createAdjustment(CardBalance balance, CardTransaction entry) {  // line 8
        BigDecimal expected = entry == null ? BigDecimal.ZERO : entry.getAmount();  // line 9
        BigDecimal actual = balance.getAmount();                       // line 10
        Adjustment adjustment = new Adjustment();                      // line 11
        adjustment.setCardId(balance.getCardId());
        adjustment.setRunDate(balance.getDate());
        adjustment.setExpectedAmount(expected);
        adjustment.setActualAmount(actual);
        adjustment.setDifference(actual.subtract(expected));           // line 16
        adjustment.setStatus("OPEN");
        adjustments.save(adjustment);                                  // line 19
        // khong co unique constraint (run_date, card_id) de chong trung
    }
}

@Entity
@Table(name = "adjustments")
class Adjustment {                                                     // line 24
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long cardId;
    private LocalDate runDate;
    private BigDecimal expectedAmount;
    private BigDecimal actualAmount;
    private BigDecimal difference;
    private String status;
    // getters/setters omited
}` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  datasource:
    url: jdbc:postgresql://postgres:5432/card
    username: card_user
    password: \${DB_PASSWORD}          # line 6
    hikari:
      maximum-pool-size: 20            # line 8
  task:
    scheduling:
      pool:
        size: 2                        # line 12

logging:
  level:
    com.example.card: INFO          # line 16

# Ghi chu PR:
# - chua co cau hinh spring.jackson.time-zone / user.timezone
# - chua co bean Clock voi ZoneId Asia/Ho_Chi_Minh   # line 21
# - chua co ShedLock (bang shedlock, @EnableSchedulerLock)
# - container Docker mac dinh chay UTC

server:
  port: 8080
  shutdown: graceful` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại job đối soát cho đúng (chỉ một pod chạy, chia batch có transaction riêng, không nạp hết dữ liệu vào bộ nhớ, so sánh tiền đúng cách, mốc thời gian theo Asia/Ho_Chi_Minh, lỗi phải lộ ra thay vì bị nuốt) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: tiền bị điều chỉnh trùng/sai → sập hệ thống vì bộ nhớ và transaction giữ kết nối quá lâu → đối soát sai ngày → lỗi bị nuốt không ai biết. Hệ thống có mấy pod, cron @Scheduled ở mỗi pod có tự tránh nhau không? @Transactional bao cả job 40 phút sẽ giữ luồng kết nối Hikari nào?',
    'Tính số học: findAll() 2 triệu dòng entity cộng HashMap tốn khoảng bao nhiêu bộ nhớ so với heap của pod? BigDecimal "100.0" và "100.00" có bằng nhau theo equals không (khác scale)? Container mặc định UTC trong khi nghiệp vụ là ngày Việt Nam (UTC+7) thì mốc ngày lệch thế nào?',
    'Khi một dòng lỗi giữa chừng, catch ở dòng 47–48 làm gì với stack trace, với bản ghi ReconciliationRun và với lần chạy lại ngày mai? Chạy lại cùng một ngày thì bảng adjustments có chống trùng không?',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: job chạy trùng trên cả 3 pod (tạo bút toán điều chỉnh trùng, sai tiền), @Transactional bao trọn 40 phút giữ kết nối và khoá quá lâu, và findAll() nạp 2 triệu dòng vào heap dễ OutOfMemoryError. Thêm 3 major: so sánh BigDecimal bằng equals nên lệch scale bị báo nhầm là lệch tiền, mốc thời gian theo múi giờ mặc định của máy chủ (UTC) thay vì Asia/Ho_Chi_Minh nên đối soát sai ngày, và nuốt exception chỉ log.info khiến kế toán tưởng đã đối soát xong. Không approve; đề xuất bản sửa theo hướng một pod chạy, chia batch và lộ lỗi đúng cách.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ReconciliationJob 15 | @Scheduled chạy trên **cả 3 pod** cùng lúc, không có ShedLock hay khoá phân tán nào | Ba pod cùng đối soát, cùng tạo bút toán điều chỉnh cho cùng một dòng lệch: adjustment nhân ba, số dư bị sửa sai trực tiếp — sai tiền |
| Blocker | ReconciliationJob 16 | @Transactional bao cả job 40 phút: giữ một kết nối Hikari và vùng undo/log suốt thời gian chạy | Pod treo một kết nối 40 phút (pool chỉ có 20), transaction dài dễ chạm timeout của proxy/DB và sập toàn bộ 40 phút công việc; nếu lỗi ở phút 39 phải rollback hết |
| Blocker | ReconciliationJob 23–24 | findAll() nạp **2 triệu dòng** entity cộng thêm HashMap vào heap | Ước tính mỗi entity kèm danh sách tốn khoảng 800 byte trở lên thì 2 triệu dòng đã vượt 1,6 GB, cộng HashMap vượt heap pod: OutOfMemoryError, pod bị restart, job không bao giờ chạy xong |
| Major | ReconciliationJob 37 | So sánh tiền bằng BigDecimal.equals: so cả scale | Số tiền 100.0 ở sổ cái và 100.00 ở số dư thẻ bị coi là lệch, sinh adjustment giả hàng loạt mỗi đêm; kế toán ngập trong lệch giả và bỏ sót lệch thật |
| Major | ReconciliationJob 15, 18 | Cron không chỉ định zone và LocalDateTime.now() lấy theo múi giờ máy chủ (mặc định UTC) thay vì Asia/Ho_Chi_Minh | Job ghi chạy 1:00 UTC tức 8:00 giờ Việt Nam (sát hạn nộp báo cáo), và ngày đối soát lệch ở biên nửa đêm: giao dịch đầu ngày bị tính sang ngày hôm trước |
| Major | ReconciliationJob 47–48 | catch Exception chỉ log.info với getMessage(): nuốt lỗi, mất stack trace, không ghi trạng thái FAILED | Đêm đó đối soát hỏng nhưng không ai hay: không có dòng DONE giả cũng không có cảnh báo, kế toán tưởng đã khoá sổ, sai lệch tiền chỉ lộ ra khi kiểm toán tuần sau |
| Minor | ReconciliationService 19 | Bảng adjustments không có unique constraint theo (run_date, card_id) | Chạy lại job (kể cả cố ý) tạo bút toán trùng cho cùng một ngày và thẻ mà không bị chặn ở tầng DB |
| Minor | ReconciliationJob 23–45 | Không có điểm kiểm tra tiến độ (checkpoint): chết giữa chừng phải làm lại từ đầu | Job 40 phút lỗi ở 80% chặng vẫn phải chạy lại toàn bộ, càng sát giờ chốt sổ 8:00 càng dễ trượt tiến độ |

### Bản sửa đề xuất

~~~java
@Component
@RequiredArgsConstructor
public class ReconciliationJob {

    private final BatchService batches;          // bean khac: transaction theo batch
    private final ReconciliationRunRepository runs;
    private final Clock clock;                   // Clock.system(ZoneId.of("Asia/Ho_Chi_Minh"))

    @Scheduled(cron = "0 0 1 * * *", zone = "Asia/Ho_Chi_Minh")
    @SchedulerLock(name = "dailyReconciliation", lockAtMostFor = "PT1H", lockAtLeastFor = "PT5M")
    public void runDailyReconciliation() {
        LocalDate date = LocalDate.now(clock);
        long lastId = 0;
        int matched = 0, mismatched = 0;
        try {
            while (true) {
                var batch = batches.processBatch(date, lastId, 5000);
                if (batch.processed() == 0) break;
                matched += batch.matched(); mismatched += batch.mismatched();
                lastId = batch.lastId();
            }
            runs.save(ReconciliationRun.done(date, matched, mismatched));
        } catch (RuntimeException ex) {
            log.error("Doi soat that bai cho {}", date, ex);   // co stack trace
            runs.save(ReconciliationRun.failed(date, ex.getMessage()));
            throw ex;                                              // de he thong canh bao
        }
    }
}
~~~

- **Chỉ một pod chạy**: thêm ShedLock (dependency shedlock-spring và shedlock-provider-jdbc-template cho Spring Boot 3.x), bật @EnableSchedulerLock và tạo bảng shedlock(name, locked_at, lock_until, locked_by) trong PostgreSQL. Pod giành được khoá mới chạy; lockAtMostFor PT1H phải lớn hơn thời gian chạy tối đa 40 phút cộng biên an toàn.
- **Transaction theo từng batch**: BatchService.processBatch() ở bean khác, mang @Transactional riêng cho 5.000 dòng, để mỗi batch giữ kết nối vài giây rồi nhả. Lỗi ở batch sau không cuốn theo các batch trước, và không còn transaction 40 phút giữ kết nối Hikari.
- **Không nạp hết vào heap**: duyệt theo con trỏ khoá tăng dần (WHERE id > lastId ORDER BY id LIMIT 5000), tức keyset pagination; bộ nhớ chỉ chứa một batch tại một thời điểm. Tránh dùng JPA Stream kéo dài qua nhiều transaction vì stream đó xung đột với cách chia batch ở trên.
- **So sánh tiền đúng cách**: dùng compareTo() != 0 thay vì equals(), để 100.0 và 100.00 được coi là bằng nhau; mọi so sánh BigDecimal về tiền đều nên dùng compareTo.
- **Mốc thời gian rõ ràng**: cron đặt zone Asia/Ho_Chi_Minh, ngày nghiệp vụ lấy từ Clock cố định ZoneId đó qua LocalDate.now(clock) — vừa đúng múi giờ Việt Nam vừa kiểm thử được bằng Clock cố định trong test.
- **Lộ lỗi thay vì nuốt lỗi**: bắt lỗi thì log.error kèm stack trace, ghi bản ghi FAILED và ném lại để hệ thống giám sát nhìn thấy; tuyệt đối không ghi DONE khi job chưa chạy xong.
- **Chống trùng khi chạy lại**: thêm unique constraint (run_date, card_id) cho bảng adjustments ở tầng DB làm chốt cuối, kể cả khi có người chạy tay lại job.

### Test cần thêm trước khi approve

- **Test chạy trùng**: dựng hai instance job dùng chung một PostgreSQL (Testcontainers), kích hoạt cùng lúc, assert chỉ một instance chạy và số adjustment chỉ bằng một lần đối soát.
- **Test múi giờ biên**: cố định Clock ở 2026-12-02T00:30 theo Asia/Ho_Chi_Minh, assert ngày đối soát là 2026-12-02 (không phải 2026-12-01 theo UTC).
- **Test scale của BigDecimal**: một dòng số dư 100.00 và sổ cái 100.0 phải được tính là matched, không tạo adjustment.
- **Test lỗi giữa chừng**: ép batch thứ ba ném lỗi, assert hai batch đầu vẫn được commit, bản ghi run ở trạng thái FAILED, và chạy lại job không tạo adjustment trùng.
- **Test dữ liệu lớn**: nạp 200.000 dòng mẫu trong test hiệu năng riêng, assert heap không tăng tuyến tính theo tổng số dòng (chỉ chứa một batch) và job hoàn thành không OutOfMemoryError.
- **Test transaction ngắn**: trong lúc job chạy, assert kết nối Hikari được nhả sau mỗi batch để các request web vẫn lấy được kết nối.

### Cách viết comment review

- Blocker: "Job chạy trên cả 3 pod cùng 1:00 nên sẽ tạo adjustment nhân ba. Cần ShedLock để chỉ một pod giành khoá (đã có mẫu code ở bản sửa)."
- Blocker: "@Transactional bao cả job 40 phút giữ kết nối Hikari suốt thời gian đó và một lỗi ở cuối cuốn bay toàn bộ. Chia batch 5.000 dòng, mỗi batch một transaction ở bean riêng."
- Blocker: "findAll() 2 triệu dòng cộng HashMap sẽ vượt heap của pod và OutOfMemoryError ngay đêm đầu. Duyệt theo con trỏ id tăng dần như bản sửa."
- Major: "equals() của BigDecimal so cả scale: 100.0 và 100.00 sẽ báo lệch giả. Dùng compareTo() != 0 cho mọi so sánh tiền."
- Major: "LocalDateTime.now() lấy giờ UTC của container trong khi nghiệp vụ là ngày Việt Nam. Đặt zone cho cron và tiêm Clock cố định Asia/Ho_Chi_Minh."
- Major: "catch chỉ log.info getMessage() làm lỗi biến mất không dấu vết và kế toán tưởng đã đối soát xong. Log error kèm stack trace, ghi FAILED và ném lại."
- Khen phần làm tốt (ghi bản ghi run kèm số liệu, tách ReconciliationService) và đề nghị pair về ShedLock trước khi sửa tiếp.

> Senior tip: Mọi job định kỳ chạy trên hệ thống nhiều pod mình đều soi bốn câu: chỉ một pod có chạy không (ShedLock), transaction có bị kéo dài quá vài phút không, dữ liệu có nạp hết vào heap không, và lỗi có lộ ra bằng trạng thái FAILED cùng cảnh báo không. Thêm hai thói quen nhỏ: mọi mốc thời gian nghiệp vụ đều đi qua Clock có ZoneId tường minh, và mọi phép so sánh tiền đều dùng compareTo. Một lần job đối soát âm thầm lỗi suốt ba đêm chỉ vì log.info nuốt exception — từ đó trong team mình, catch mà không đổi trạng thái thành FAILED coi như chưa viết xong.`,
  rubric: [
    'Chỉ ra @Scheduled chạy trên cả 3 pod không có ShedLock nên tạo bút toán điều chỉnh trùng, sai tiền',
    'Chỉ ra @Transactional bao cả job 40 phút giữ kết nối Hikari quá lâu và rủi ro rollback toàn bộ',
    'Chỉ ra findAll() 2 triệu dòng vào heap gây OutOfMemoryError, đề xuất duyệt theo batch/keyset pagination',
    'Chỉ ra so sánh BigDecimal bằng equals sai vì khác scale (100.0 khác 100.00), đề xuất compareTo',
    'Chỉ ra LocalDateTime.now()/cron không theo Asia/Ho_Chi_Minh nên lệch ngày đối soát ở biên nửa đêm',
    'Chỉ ra catch chỉ log.info nuốt exception, mất stack trace, không ghi FAILED khiến lỗi im lặng',
    'Đề xuất test: chạy trùng hai instance, Clock cố định biên múi giờ, lệch scale, lỗi giữa chừng khi chạy lại không trùng',
  ],
  tags: ['code-review', 'scheduled', 'shedlock', 'distributed-lock', 'transaction', 'batch', 'pagination', 'bigdecimal', 'timezone', 'clock', 'exception-handling', 'unique-constraint', 'pull-request'],
},
{
  id: 'lab-review-024',
  category: 'review',
  title: 'PR "Thêm cache Redis cho trang sản phẩm"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Catalog** của một sàn thương mại điện tử **Nha Sang** (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7, 4 pod sau load balancer, container múi giờ Asia/Ho_Chi_Minh). Trang chi tiết sản phẩm phục vụ web và app mobile, có hai ngôn ngữ tiếng Việt và tiếng Anh, giá thay đổi nhiều lần mỗi ngày trong các đợt khuyến mãi. Trang đón khoảng 8.000 request mỗi phút vào giờ cao điểm; catalog có khoảng 42.000 sản phẩm.

Một dev mid mở PR thêm **cache Redis** bằng Spring Cache. PR còn thêm một Caffeine local cho 1.000 SKU nóng và một endpoint admin đổi giá. CI xanh (unit test mock repository). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; sale lớn bắt đầu sau 2 giờ.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (khách nhìn thấy sai ngôn ngữ/sai giá, lỗi 500 khi đọc cache) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7521.md', lang: 'text', content: `PR #7521  feat(product): thêm cache Redis cho trang chi tiết sản phẩm
Tác giả: minh.nguyen   Người review: bạn, lead.chi   Base: release/2026.12

## Nội dung
- ProductFacade.getProduct(productId, locale): tra chi tiết sản phẩm có cache
- @Cacheable(value = "product", key = "#productId") trên private load(productId, locale)
- ProductFacade.getProduct() gọi load() ngay trong cùng class
- Thêm Caffeine "hotProducts" cho 1.000 SKU nóng (maximumSize=10000, không có expire)
- ProductFacade.updatePrice(): cập nhật giá trong PostgreSQL, không evict cache
- ProductFacade.changePrice(): @CachePut(value = "product", key = "#productId") trả về entity
- Controller trả thẳng entity Product cho client (không dùng DTO)
- application.yml: spring.cache.type=redis, cấu hình Caffeine riêng

## Lý do
- Trang chi tiết sản phẩm p95 = 480 ms, ~70% thời gian ở DB query.
- Lưu lượng: ~8.000 request/phút giờ cao điểm; catalog ~42.000 sản phẩm, 2 ngôn ngữ.
- Giá thay đổi nhiều lần trong ngày trong đợt khuyến mãi; sale lớn sau 2 giờ.

## Ghi chú
- CI xanh: unit test dùng SimpleCacheManager trong RAM, mock repository, gọi getProduct() với 1 sản phẩm và 1 locale.
- Test tay local (1 pod, Redis riêng): đổi giá thay giá mới.
- Chưa test với 4 pod, chưa test 2 locale, chưa test rollback, chưa đo hit rate hoặc dung lượng entry.
- Thành phần Redis chỉ dùng ở endpoint admin changePrice(); getProduct() đọc Caffeine "hotProducts".` },
    { name: 'ProductFacade.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ProductFacade {                                    // line 1

    private final ProductRepository products;                   // line 3
    private final ProductAssembler assembler;                   // line 4
    private final Cache hotProducts;                            // line 5: Caffeine, top 1000 SKU

    public Product getProduct(Long productId, Locale locale) {  // line 8
        Product cached = hotProducts.getIfPresent(productId);   // line 10
        if (cached != null) {                                   // line 11
            return cached;                                      // line 12
        }
        return load(productId, locale);                         // line 13
    }

    @Cacheable(value = "product", key = "#productId")           // line 17
    private Product load(Long productId, Locale locale) {        // line 18
        Product product = products.findById(productId)           // line 20
                .orElseThrow(() -> new ProductNotFoundException(productId)); // line 21
        product.setDisplayName(assembler.displayName(product, locale)); // line 23
        hotProducts.put(productId, product);                    // line 24
        return product;                                         // line 25
    }

    @Transactional                                              // line 28
    public void updatePrice(Long productId, BigDecimal newPrice) { // line 29
        Product product = products.findById(productId)           // line 31
                .orElseThrow(() -> new ProductNotFoundException(productId)); // line 32
        if (newPrice.signum() <= 0) {                            // line 34
            throw new IllegalArgumentException("price must be positive"); // line 35
        }
        product.setPrice(newPrice);                              // line 37
        products.save(product);                                  // line 38
        // khong co hotProducts.invalidate(productId) va khong co evict "product" // line 39
    }

    @CachePut(value = "product", key = "#productId")             // line 42
    public Product changePrice(Long productId, BigDecimal newPrice) { // line 43
        Product product = products.findById(productId)           // line 45
                .orElseThrow(() -> new ProductNotFoundException(productId)); // line 46
        product.setPrice(newPrice);                              // line 48
        products.save(product);                                  // line 49
        return product;                                          // line 50
    }

    @Transactional(readOnly = true)                              // line 53
    public List<Product> listByCategory(Long categoryId) {       // line 54
        return products.findByCategoryId(categoryId);            // line 56
    }
}` },
    { name: 'Product.java', lang: 'java', content: `@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)          // line 7
    private Long id;

    private String sku;                                          // line 10
    private BigDecimal price;
    private String currency;
    private String displayName;                                  // ten da dich, gan o facade

    @ManyToOne(fetch = FetchType.LAZY)                           // line 15
    @JoinColumn(name = "category_id")
    private Category category;

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY, cascade = CascadeType.ALL) // line 18
    private List<ProductTranslation> translations = new ArrayList<>();

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY)      // line 21
    private List<Review> reviews = new ArrayList<>();

    // getters/setters omited o day de ngan gon
    public Long getId() { return id; }                           // line 25
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public List<ProductTranslation> getTranslations() { return translations; }
    public List<Review> getReviews() { return reviews; }
    public Category getCategory() { return category; }
}

@Entity
@Table(name = "categories")
class Category {                                                 // line 36
    @Id private Long id;
    private String name;

    @OneToMany(mappedBy = "category", fetch = FetchType.LAZY)     // line 40
    private List<Product> products = new ArrayList<>();           // vong lap: Product -> Category -> products -> Product
}

@Entity
@Table(name = "product_translations")
class ProductTranslation {                                       // line 45
    @Id private Long id;
    private String locale;                                       // "vi-VN", "en-US"
    private String name;
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)                           // line 51
    private Product product;                                     // vong lap: Product -> translations -> product
}

@Entity
@Table(name = "reviews")
class Review {                                                   // line 58
    @Id private Long id;
    private Long productId;
    private String authorEmail;                                  // thong tin ca nhan
    private String body;
    private Integer rating;
}` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  application:
    name: catalog-api
  cache:
    type: redis                        # line 4
    redis:
      use-key-prefix: true             # line 6
      # time-to-live chua cau hinh     # line 7
      cache-null-values: true          # line 8
  data:
    redis:
      host: redis.internal             # line 11
      port: 6379
      timeout: 2000ms                  # line 13
      lettuce:
        pool:
          max-active: 32
          max-idle: 16
          min-idle: 4
  caffeine:
    spec: maximumSize=10000            # line 17: khong co expireAfterWrite/access
  datasource:
    url: jdbc:postgresql://postgres:5432/catalog
    username: catalog_user
    password: DB_PASSWORD_ENV          # line 22
    hikari:
      maximum-pool-size: 20
      connection-timeout: 3000
      pool-name: catalog-pool
  jpa:
    open-in-view: false
    properties:
      hibernate:
        jdbc:
          batch_size: 50

server:
  port: 8080
  shutdown: graceful
  tomcat:
    threads:
      max: 200
      min-spare: 20
    connection-timeout: 20000

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  endpoint:
    health:
      show-details: when-authorized

logging:
  level:
    org.springframework.cache: DEBUG   # line 26

# Ghi chu PR:
# - getProduct() doc Caffeine "hotProducts" truoc, nen Redis "product" han che co huong
# - khong co bean RedisCacheManager tuy chinh, khong co TTL, khong co CacheErrorHandler
# - khong co co so hit rate; chua test 2 locale, 4 pod, rollback
# - caffeine chi co maximumSize, khong co expire; Redis khong co time-to-live` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần cache cho trang sản phẩm cho đúng (hiệu lực của @Cacheable, khoá đủ locale, DTO thay vì entity, TTL, xoá cache qua CacheManager khi đổi giá và khi đổi trạng thái) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: khách nhìn thấy sai ngôn ngữ/sai giá → lỗi 500 hoặc StackOverflowError khi serialize → cache không bao giờ có hiệu lực. @Cacheable đặt trên method private và getProduct() gọi load() trong cùng class có đi qua proxy Spring không? Cache nào thực sự được đọc: Redis hay Caffeine?',
    'Khoá cache chỉ có productId còn kết quả phụ thuộc locale; entity có quan hệ LAZY và vòng lặp hai chiều; đọc từ Redis không còn Hibernate session thì sao? updatePrice() có dòng nào xoá hotProducts hay "product" không? changePrice() dùng @CachePut và @Transactional trên cùng method: thứ tự advisor cache và transaction ra sao?',
    'Caffeine cấu hình maximumSize nhưng không expire: mục cache sống bao lâu nếu không bị xoá? hai lớp Caffeine và Redis có đồng bộ không? endpoint danh sách trả entity vòng lặp thì serialization ra sao? Cần test nào với 4 pod, 2 locale, rollback và Redis/Caffeine down?',
  ],
  answer: `**Tóm tắt:** PR tưởng đã thêm cache Redis cho trang sản phẩm nhưng cache Spring Cache không bao giờ chạy: {{@Cacheable}} nằm trên method private {{load()}} và {{getProduct()}} gọi method đó ngay trong cùng class (self-invocation), nên lời gọi không đi qua proxy Spring. Bản cache hiệu lực chỉ là Caffeine local {{hotProducts}}, mỗi pod một bản, không TTL và không bị xoá khi đổi giá, nên 4 pod có thể trả giá và ngôn ngữ khác nhau. Thêm các vấn đề lớn: khoá cache thiếu locale, cache thẳng entity JPA có quan hệ LAZY và vòng lặp (Jackson StackOverflowError, LazyInitializationException), {{updatePrice()}} không evict, {{changePrice()}} dùng {{@CachePut}} ghi cache trước commit (rollback còn dữ liệu chưa commit), và endpoint danh sách cũng trả entity vòng lặp. Không approve; đề xuất cache DTO record, key đủ locale, evict qua CacheManager, TTL và test tích hợp.

### Giải thích thuật ngữ cho người mới

- **Cache** là bản sao tạm của dữ liệu đắt đỏ để đọc lại nhanh. Đánh đổi luôn là: bản sao có thể **cũ hơn** bản gốc, nên phải có TTL (hạn sống tự động) và phải xoá/bỏ qua khi bản gốc thay đổi. Ví dụ đời thường: bảng giá dán ở cửa hàng vs bản photo trong máy tính bán hàng — nếu không thu photo lại khi giá đổi, khách trả giá cũ.
- **Proxy trong Spring** là lớp bọc bean do Spring tạo. Khi controller gọi service, request đi qua lớp bọc để chèn cache/transaction. Nếu method tự gọi method khác trong **cùng class**, lời gọi không đi qua lớp bọc, nên annotation bị bỏ qua: gọi là **self-invocation**. Ví dụ: nhân viên nội bộ gọi trực tiếp đồng nghiệp thay vì qua quy trình duyệt, nên quy trình không áp dụng.
- **JPA entity** là class Java ánh xạ một bảng dữ liệu. Quan hệ đánh dấu **LAZY** nghĩa là chỉ tải khi thật sự cần truy cập, và muốn tải phải có phiên làm việc Hibernate (session) đang mở. **DTO** (data transfer object) là class chỉ chứa đúng trường cần gửi ra ngoài, không có quan hệ vòng lặp, không gắn database. DTO giống tờ phiếu tóm tắt gồm tên, giá, ngôn ngữ — thay vì đưa cả cuốn sổ tay gốc cho khách xem.
- **Jackson** là thư viện chuyển object Java thành JSON và ngược lại. Khi object có quan hệ hai chiều (A trỏ B, B trỏ A), Jackson đi vòng lặp và có thể gây **StackOverflowError**; khi không còn Hibernate session, truy cập quan hệ LAZY gây **LazyInitializationException**.
- **TTL (time to live)** là hạn sống của mỗi mục cache; hết hạn thì tự bị xoá. TTL dài là con dao hai mặt: đỡ phải xoá thủ công, nhưng giữ dữ liệu cũ lâu hơn.
- **Caffeine** là cache local trong bộ nhớ của một tiến trình Java, rất nhanh nhưng **không chia sẻ** giữa các pod. Redis là cache dùng chung qua mạng, nhanh nhưng phụ thuộc mạng/Redis. Hai lớp này phải cùng đồng bộ, nếu không thì pod nào có bản cũ sẽ trả bản cũ.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ProductFacade 17–25 | {{@Cacheable}} đặt trên method **private** {{load()}}, mà {{getProduct()}} gọi {{load()}} trong cùng class (self-invocation): lời gọi không qua proxy Spring nên annotation bị bỏ qua | Cache không bao giờ có hiệu lực: mỗi request vẫn đánh PostgreSQL, mục tiêu p95 không đạt; unit test mock repository không bắt được vì mock đi đường khác |
| Blocker | ProductFacade 10–13, 17–25 | Khoá cache/chỉ key là {{#productId}}, còn {{load()}} dùng {{locale}} để chọn tên và sửa {{displayName}}; Caffeine key cũng chỉ là productId | Người dùng mở tiếng Anh trước thì bản tiếng Anh được cache; người dùng tiếng Việt vào sau nhận tên tiếng Anh (và ngược lại) — sai dữ liệu hiển thị, mỗi pod có thể khác nhau |
| Blocker | Product.java 15–21, 40, 51 | Cache thẳng entity JPA có quan hệ LAZY (category, translations, reviews) và quan hệ vòng lặp hai chiều; Jackson serialize để ghi Redis/phản hồi | Đọc từ Redis không còn Hibernate session → LazyInitializationException (500); vòng lặp Product ↔ Category/Review → StackOverflowError; pod tiêu CPU/bộ nhớ khi nhiều request |
| Major | application.yml 17, ProductFacade 24 | Caffeine {{hotProducts}} chỉ đặt maximumSize=10000, **không** expireAfterWrite/access; Redis không có TTL; mục cache sống tới khi bị xoá hoặc pod restart | Sai giá/sai tên sống vô thời hạn trong một pod; bộ nhớ phình theo 10.000 entry, và vì annotation không chạy nên không có lớp Redis nào chốt an toàn |
| Major | ProductFacade 28–39 | {{updatePrice()}} sửa PostgreSQL nhưng không invalidate {{hotProducts}} và không evict {{product}} (cache không chạy) | Khách thấy giá cũ, đơn tạo theo giá cũ; sau khuyến mãi lệch giá kéo dài, kế toán đối soát lệch |
| Major | ProductFacade 42–50 | {{changePrice()}} dùng {{@CachePut}} trên method public có {{@Transactional}}: theo mặc định advisor cache bọc ngoài transaction nên ghi cache **trước khi commit**; key thiếu locale và giá trị là entity có LAZY | Nếu transaction rollback (ràng buộc/violation sau đó), Redis vẫn giữ giá mới trong khi DB vẫn giá cũ; với 2 locale thì chỉ một ngôn ngữ được lưu; serialize entity có thể lỗi |
| Major | ProductFacade 10–13, 42–50 | Hai lớp không đồng bộ: đọc {{hotProducts}} (Caffeine) trước, còn ghi/evict nhắm {{product}} (Redis); annotation không chạy nên Redis gần như không dùng | Ngay cả khi sửa Redis, mỗi pod vẫn phục vụ bản Caffeine cũ cho tới khi bị xoá/restart; 4 pod có 4 bản giá khác nhau trong cùng một lúc |
| Minor | ProductFacade 8–13, 53–56 | Không validate productId (null/0/âm) và key Long; Caffeine không chấp nhận key null; endpoint danh sách trả entity có {{reviews}} chứa email người review | productId lạ/lỗi có thể gây NPE 500; danh sách phình và lộ dữ liệu cá nhân; cache/danh sách không dùng DTO nên khó kiểm soát kích thước |
| Minor | Product.java 21, 58 | Entity cache chứa toàn bộ {{reviews}} (kèm authorEmail) thay vì chỉ những trường công khai | Mỗi entry phình lớn, Redis/RAM tốn kém, và rò rỉ dữ liệu người đánh giá; nên cache DTO chỉ giữ trường hiển thị, tải review riêng nếu cần |

### Bản sửa đề xuất

~~~java
public record ProductView(Long id, String name, BigDecimal price, String currency, String categoryName) {}

@Service
@RequiredArgsConstructor
public class ProductFacade {
    private final ProductRepository products;
    private final CacheManager cacheManager;

    @Cacheable(value = "product-v2", key = "#productId + ':' + #locale.toLanguageTag()")
    public ProductView getProduct(Long productId, Locale locale) {
        Product p = products.findById(productId).orElseThrow(() -> new ProductNotFoundException(productId));
        return ProductView.of(p, locale);
    }

    @Transactional
    public void updatePrice(Long productId, BigDecimal newPrice) {
        Product p = products.findById(productId).orElseThrow();
        p.setPrice(newPrice);
        products.save(p);
        var cache = cacheManager.getCache("product-v2");
        cache.clear(); // hoac evict theo locale da ho tro
    }
}
~~~

- **Đặt cache trên method public của bean được gọi từ bên ngoài** (controller/service ngoài), không self-invocation; nếu buộc phải tách logic, tách method cache sang bean khác. Bản sửa đưa {{@Cacheable}} lên {{getProduct()}} public và bỏ annotation trên private helper.
- **Khoá phải chứa mọi tham số làm thay đổi kết quả**: productId cộng locale chuẩn hoá (vi-VN, en-US). Dùng {{#locale.toLanguageTag()}} thay vì chuỗi thô từ header, để "vi", "vi_VN", "VI-VN" không tạo nhiều khoá.
- **Cache DTO record phẳng**, không chứa quan hệ LAZY hay vòng lặp; {{ProductView.of(p, locale)}} gom dữ liệu trong một query/session và chỉ trả trường công khai. Như vậy đọc từ Redis không cần Hibernate session, Jackson không vòng lặp, caller không sửa được dữ liệu cache.
- **Thêm TTL** cho từng cache (ví dụ 10 phút cho giá sản phẩm, ngắn hơn cho khuyến mãi) qua bean {{RedisCacheManager}} với defaultCacheConfig().entryTtl(Duration.ofMinutes(10)) và cấu hình Caffeine tương đương (expireAfterWrite). TTL là chốt an toàn cuối: kể cả quên xoá ở một đường ghi nào đó, dữ liệu cũ cũng tự hết hạn.
- **Xoá cache qua CacheManager** bằng đúng khoá/suy ra của @Cacheable, sau khi transaction commit (đăng ký afterCommit), không xoá trong transaction chưa commit. Với nhiều locale, evict hết biến thể của sản phẩm đó; nếu đổi giá hàng loạt, có thể xoá theo pattern/namespace và chấp nhận hit rate tạm giảm. Thứ tự đúng: lưu DB → commit → xoá cache; request tiếp theo nạp giá mới.
- **Bỏ @CachePut trong transaction**: nếu cần cập nhật cache ngay, hãy cập nhật sau commit hoặc dùng outbox/event; không ghi giá chưa commit vào cache. Với admin đổi giá, cách đơn giản là evict sau commit và để lần đọc sau nạp lại.
- **Endpoint danh sách trả DTO phẳng** và không cache entity; nếu cần cache, cache DTO đã gom, và tách review ra khỏi entry chính để tránh lộ dữ liệu cá nhân/phình entry.

### Test cần thêm trước khi approve

- **Integration test với Redis thật (Testcontainers)**: gọi {{getProduct()}} hai lần cùng productId và locale, đếm số lần repository bị gọi — đúng 1 lần lần đầu, lần hai từ cache. Test này bắt được lỗi private/self-invocation mà unit test mock không bắt được.
- **Test 2 locale**: gọi vi-VN rồi en-US cho cùng sản phẩm, assert tên khác nhau và repository bị gọi 2 lần (2 khoá cache khác nhau); gọi lại lần đầu và assert vẫn đúng.
- **Test 4 pod/Caffeine**: hai instance dùng cùng Redis nhưng Caffeine riêng; đổi giá qua pod A, assert pod B không trả giá cũ (evict qua Redis/CacheManager hoặc xoá local theo cơ chế được thiết kế).
- **Test đổi giá và rollback**: cache giá cũ, gọi updatePrice commit, assert lần đọc sau thấy giá mới; ép transaction rollback sau khi @CachePut, assert Redis không còn giá mới.
- **Test serialize**: đọc lại giá trị cache bằng đúng serializer Jackson, assert không StackOverflowError và không LazyInitializationException; kiểm tra entry không chứa email/collection reviews.
- **Test TTL**: đặt TTL 1 giây trong test, chờ hết hạn, assert lần gọi tiếp theo đọc lại DB.
- **Test Redis/Caffeine down**: tạm dừng Redis (và/hoặc Caffeine không có), assert ứng dụng fallback hợp lý (đọc DB hoặc trả lỗi rõ ràng), không treo vô hạn.

### Cách viết comment review

- Blocker: "{{load()}} là private và getProduct() gọi cùng class nên @Cacheable không qua proxy, cache không bao giờ chạy; hiệu lực chỉ còn Caffeine local. Đặt @Cacheable trên method public như bản sửa attached."
- Blocker: "Key chỉ có productId nhưng load() dùng locale để chọn tên; user en vào trước thì user vi nhận tên tiếng Anh. Đề xuất key gồm locale chuẩn hoá."
- Blocker: "Cache entity JPA có quan hệ LAZY và vòng lặp: đọc từ Redis không còn session, Jackson đi vòng Product → Category → reviews. Đề xuất cache DTO record phẳng như bản sửa."
- Major: "updatePrice() không invalidate hotProducts hay product, nên khách thấy giá cũ. Mọi đường ghi giá/trạng thái phải evict sau commit qua CacheManager."
- Major: "changePrice() dùng @CachePut trên method có @Transactional; cache ghi trước commit nên rollback vẫn để dữ liệu mới trong cache. Dùng evict sau commit hoặc cập nhật sau commit."
- Major: "Hai lớp Caffeine và Redis không đồng bộ: đọc Caffeine, ghi/evict Redis. Nên chọn một đường đọc chuẩn hoá hoặc evict cả hai qua cùng một cổng."
- Minor: "Thiếu validate productId; entity cache chứa reviews và authorEmail, phình entry và rò rỉ dữ liệu. Dùng DTO công khai và tách review."
- Khen phần làm tốt (đã nghĩ tới Caffeine cho SKU nóng, tách assembler) và đề nghị pair 30 phút về proxy Spring Cache và thứ tự advisor cache/transaction trước khi sửa tiếp.

> Senior tip: Mình soi mọi PR cache theo bốn câu: annotation có qua proxy không (public, không self-invocation), khoá có đủ mọi tham số ảnh hưởng kết quả không, giá trị cache là DTO phẳng hay entity dính LAZY/vòng lặp, và mọi đường ghi có đường xoá/TTL kèm theo không. Thêm một điểm riêng cho cache nhiều lớp: đọc và ghi/evict có cùng một đường không, và mỗi pod có bản local riêng thì cách nào đồng bộ? Phần lớn sự cố cache (sai ngôn ngữ, sai giá, 500 lúc nửa đêm) mình từng xử lý đều nằm trong bốn câu này, và unit test mock repository hầu như không bắt được.`,
  rubric: [
    'Chỉ ra @Cacheable trên method private và self-invocation từ getProduct() nên annotation bị bỏ qua, cache không hiệu lực; đề xuất đặt trên method public đi qua proxy',
    'Chỉ ra khoá chỉ có productId còn locale ảnh hưởng tên/displayName nên hai ngôn ngữ dùng chung một bản cache, đề xuất key gồm locale chuẩn hoá',
    'Chỉ ra cache entity JPA có quan hệ LAZY và vòng lặp hai chiều gây LazyInitializationException/StackOverflowError, đề xuất cache DTO record phẳng',
    'Chỉ ra Caffeine hotProducts không TTL và updatePrice không evict/hotProducts.invalidate, đề xuất TTL và evict sau commit qua CacheManager',
    'Chỉ ra @CachePut trong @Transactional ghi cache trước commit, rollback còn dữ liệu chưa commit; đề xuất evict/cập nhật sau commit',
    'Chỉ ra hai lớp Caffeine và Redis không đồng bộ (đọc Caffeine, ghi/evict Redis) nên 4 pod có bản giá cũ, đề xuất một đường đọc/ghi đồng bộ',
    'Chỉ rà thêm: thiếu validate productId, entity chứa reviews/authorEmail làm phình entry/rò rỉ, endpoint danh sách trả entity vòng lặp; đề xuất DTO và test tích hợp 4 pod/2 locale/rollback/TTL/fallback',
  ],
  tags: ['code-review', 'redis', 'spring-cache', 'caffeine', 'local-cache', 'self-invocation', 'proxy', 'locale', 'jpa', 'lazy-initialization', 'jackson', 'serialization', 'ttl', 'cache-eviction', 'cacheput', 'transaction', 'dto', 'pull-request'],
},
{
  id: 'lab-review-025',
  category: 'review',
  title: 'PR "Job đối soát cuối ngày bằng @Scheduled"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Payments** của một công ty thanh toán **Thanh Toan Viet** (Spring Boot 3.3, Java 21, PostgreSQL 15, 4 pod sau load balancer, container Docker chạy múi giờ UTC). Ngân hàng đối tác đổi sang giao sao kê theo giờ: mỗi ngày có một file thoát nạp cho ngày trước, sẵn từ 00:05 giờ Việt Nam. Hệ thống cần đối soát số dư giao dịch nội bộ với các dòng trên file sao kê trước khi khoá sổ. Bảng {{payment_transactions}} hiện có khoảng 2.000.000 dòng (tháng hiện tại), nhưng chỉ khoảng 12.000 dòng thuộc ngày cần đối soát; job chạy thực tế 40–50 phút nếu quét cả bảng.

Một dev mid mở PR thêm job bằng {{@Scheduled}}, chạy mỗi giờ ở 17:05 UTC (00:05 Asia/Ho_Chi_Minh), có {{@Async}}, tự làm khoá bằng bảng {{job_lock}}, và bọc cả job trong {{@Transactional}}. CI xanh (unit test với vài dòng dữ liệu mẫu). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; mùa cao điểm bắt đầu sau 3 giờ.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (chạy trùng, sai tiền, sập bộ nhớ, lỗi im lặng) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-7611.md', lang: 'text', content: `PR #7611  feat(payments): thêm job đối soát sao kê theo giờ
Tác giả: quan.dinh   Người review: bạn, lead.ha   Base: release/2026.12

## Nội dung
- SettlementReconciliationJob.runHourlySettlement(): @Scheduled cron "5 17 * * * *", @Async, @Transactional
- JobLockService.tryLock/unlock dùng bảng job_lock name = "settlement_reconciliation", REQUIRES_NEW
- Đọc toàn bộ payment_transactions bằng findAll() (2.000.000 dòng), dùng Map<Long, PaymentTransaction>
- Với mỗi dòng trong acquirer_settlement_lines: khớp số tiền hoặc tạo adjustment
- Ghi ReconciliationRun RUNNING, nếu lỗi log.info và vào finally ghi DONE
- application.yml: scheduling pool size 2, async pool core/max 4 queue-capacity 0

## Lý do
- Ngân hàng đổi sang sao kê theo giờ; cần đối soát trước khi khoá sổ thường ngày 00:05 GMT+7.
- payment_transactions hiện có ~2.000.000 dòng trong tháng; chỉ ~12.000 dòng thuộc ngày cần đối soát.
- Job chạy 40–50 phút khi quét cả bảng; ước tính 12.000 dòng sẽ nhanh hơn nhiều.

## Ghi chú
- CI xanh: unit test với 10 dòng mẫu, mock repository, 1 pod.
- Đã test local 1 pod: chạy đúng, số liệu khớp.
- Chưa test 4 pod chạy cùng, chưa test rollback, chưa test lag/OOM, chưa test sai scale BigDecimal, chưa test múi giờ biên.
- job_lock đã có 1 dòng trước khi deploy; chưa có unique (run_date, settlement_id) trên adjustments.` },
    { name: 'SettlementReconciliationJob.java', lang: 'java', content: `@Component
@RequiredArgsConstructor
public class SettlementReconciliationJob {

    private static final Logger log = LoggerFactory.getLogger(SettlementReconciliationJob.class);
    private static final String LOCK_NAME = "settlement_reconciliation";

    private final JobLockService lockService;
    private final PaymentTransactionRepository transactions;     // payment_transactions
    private final SettlementLineRepository settlementLines;       // acquirer_settlement_lines
    private final ReconciliationService reconciliationService;
    private final ReconciliationRunRepository runs;

    @Scheduled(cron = "5 17 * * * *")                        // line 18: 17:05 UTC = 00:05 Asia/Ho_Chi_Minh
    @Async("reconciliationExecutor")                         // line 19
    @Transactional                                           // line 20
    public void runHourlySettlement() {                      // line 21
        LocalDate target = LocalDate.now().minusDays(1);      // line 22: mui gio UTC cua container
        if (!lockService.tryLock(LOCK_NAME)) {                // line 24
            log.info("Another pod holds the lock, skip");     // line 25
            return;                                          // line 26
        }
        int matched = 0, mismatched = 0;                     // line 28
        runs.save(new ReconciliationRun(target, "RUNNING", 0, 0)); // line 29
        try {
            List<PaymentTransaction> all = transactions.findAll(); // line 32
            Map<Long, PaymentTransaction> byPayment = new HashMap<>(); // line 33
            for (PaymentTransaction t : all) {                // line 34
                byPayment.put(t.getPaymentId(), t);           // line 35: dong thu 2/fee bi ghi de
            }
            List<SettlementLine> lines = settlementLines.findBySettlementDate(target); // line 38
            for (SettlementLine line : lines) {               // line 39
                PaymentTransaction t = byPayment.get(line.getPaymentId()); // line 40
                if (t == null) {                              // line 41
                    reconciliationService.createAdjustment(line, null); // line 42
                    mismatched++;                             // line 43
                } else if (t.getAmount().equals(line.getAmount())) { // line 44
                    matched++;                                // line 45
                } else {                                      // line 46
                    reconciliationService.createAdjustment(line, t); // line 47
                    mismatched++;                             // line 48
                }
            }
            runs.save(new ReconciliationRun(target, "DONE", matched, mismatched)); // line 53
        } catch (Exception ex) {                             // line 55
            log.info("Reconciliation failed: {}", ex.getMessage()); // line 56
        } finally {                                          // line 58
            lockService.unlock(LOCK_NAME);                    // line 59
            runs.save(new ReconciliationRun(target, "DONE", matched, mismatched)); // line 61
        }
    }
}

@Component
@RequiredArgsConstructor
class JobLockService {

    private final JdbcTemplate jdbc;

    @Transactional(propagation = Propagation.REQUIRES_NEW)   // line 9
    public boolean tryLock(String name) {                    // line 10
        List<String> rows = jdbc.queryForList(                // line 12
                "SELECT name FROM job_lock WHERE name = ? FOR UPDATE", String.class, name); // line 13
        return !rows.isEmpty();                              // line 14
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)   // line 17
    public void unlock(String name) {                        // line 18
        jdbc.update("DELETE FROM job_lock WHERE name = ?", name); // line 20
    }
}` },
    { name: 'ReconciliationService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class ReconciliationService {

    private final AdjustmentRepository adjustments;

    public void createAdjustment(SettlementLine line, PaymentTransaction transaction) { // line 8
        BigDecimal expected = transaction == null ? BigDecimal.ZERO : transaction.getAmount(); // line 9
        BigDecimal actual = line.getAmount();                                              // line 10
        Adjustment adjustment = new Adjustment();                                             // line 11
        adjustment.setSettlementId(line.getSettlementId());                                  // line 12
        adjustment.setRunDate(line.getSettlementDate());                                     // line 13
        adjustment.setExpectedAmount(expected);                                               // line 14
        adjustment.setActualAmount(actual);                                                   // line 15
        adjustment.setDifference(actual.subtract(expected));                                  // line 16
        adjustment.setStatus("OPEN");                                                          // line 17
        adjustments.save(adjustment);                                                          // line 18
        // khong co unique (run_date, settlement_id) de chong trung khi chay lai               // line 19
    }
}

@Entity
@Table(name = "adjustments")
class Adjustment {                                                     // line 24
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "settlement_id", nullable = false)
    private Long settlementId;

    @Column(name = "run_date", nullable = false)
    private LocalDate runDate;

    @Column(name = "expected_amount", nullable = false, precision = 19, scale = 2)
    private BigDecimal expectedAmount;

    @Column(name = "actual_amount", nullable = false, precision = 19, scale = 2)
    private BigDecimal actualAmount;

    @Column(name = "difference", precision = 19, scale = 2)
    private BigDecimal difference;

    @Column(name = "status", nullable = false, length = 20)
    private String status;

    // getters/setters omited o day de ngan gon
    public Long getId() { return id; }
    public Long getSettlementId() { return settlementId; }
    public LocalDate getRunDate() { return runDate; }
    public BigDecimal getExpectedAmount() { return expectedAmount; }
    public BigDecimal getActualAmount() { return actualAmount; }
    public BigDecimal getDifference() { return difference; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}` },
    { name: 'application.yml', lang: 'yaml', content: `spring:
  application:
    name: payments-job
  datasource:
    url: jdbc:postgresql://postgres:5432/payments
    username: payments_user
    password: DB_PASSWORD_ENV
    hikari:
      maximum-pool-size: 20
      connection-timeout: 3000
      pool-name: payments-pool
  task:
    scheduling:
      pool:
        size: 2
    execution:
      pool:
        core-size: 4
        max-size: 4
        queue-capacity: 0
      shutdown:
        await-termination: true
        await-termination-period: 30s
  jackson:
    time-zone: UTC
  jpa:
    open-in-view: false
    properties:
      hibernate:
        jdbc:
          batch_size: 100

server:
  port: 8080
  shutdown: graceful
  tomcat:
    threads:
      max: 200
      min-spare: 20

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  endpoint:
    health:
      show-details: when-authorized

logging:
  level:
    com.example.payments: INFO
    org.springframework.scheduling: INFO

# Ghi chu PR:
# - chua co ShedLock; job tu dung JobLockService bang dong job_lock
# - container Docker mac dinh UTC, cron 17:05 UTC = 00:05 Asia/Ho_Chi_Minh
# - chua co index tren payment_transactions(settlement_date) va acquirer_settlement_lines(settlement_date)
# - job cu the 40-50 phut voi 2.000.000 dong trong payment_transactions
# - khong co cau hinh Clock hoac zone cho cron
# - async pool queue-capacity 0: request tom la bi tu choi, khong co retry
# - khong co cau hinh metrics cho thoi gian chay job hoac so run that bai` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại job đối soát cho đúng (chỉ một pod chạy qua ShedLock, chạy theo batch/keyset với transaction riêng, so sánh tiền bằng compareTo, mốc thời gian theo Asia/Ho_Chi_Minh, lỗi phải lộ ra bằng FAILED và alert) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: chạy trùng/sai tiền → sập bộ nhớ/transaction dài → lệch ngày/cửa sổ → lỗi bị nuốt và DONE giả → thiếu unique/index. JobLockService.tryLock() có REQUIRES_NEW: khoá row có được giữ qua job dài không, hay bị commit/nhả khi helper kết thúc?',
    '@Async khiến @Scheduled thấy job xong khi nào? queue-capacity 0 với core/max 4 thì request nào bị từ chối và ai thấy? findAll() 2.000.000 dòng cộng HashMap tốn bao nhiêu heap so với 12.000 dòng thực sự cần? Vì sao Map<Long, PaymentTransaction> có thể sai khi một payment có nhiều dòng (phí, split)?',
    'BigDecimal "125000.00" và "125000.0" có bằng nhau theo equals không? Cron 17:05 UTC = 00:05 VN, nhưng LocalDate.now() lấy UTC: ngày đối soát và cửa sổ dữ liệu lệch ra sao? catch log.info + finally DONE làm gì với adjustment đã ghi, bản ghi run và cảnh báo? Chạy lại cùng ngày thì adjustments có chống trùng không?',
  ],
  answer: `**Tóm tắt:** PR thêm job đối soát sao kê theo giờ nhưng có 3 blocker: helper khoá dùng REQUIRES_NEW nên nhả khoá dòng {{job_lock}} ngay khi helper kết thúc, trước khi job bắt đầu transaction dài → cả 4 pod cùng chạy và tạo adjustment trùng; {{@Async}} khiến {{@Scheduled}} thấy job xong ngay khi chỉ chia việc, nên chạy thành công/đồng thời giả tạo và executor với {{queue-capacity: 0}} có thể từ chối run mà không ai biết; và {{@Transactional}} bao cả 40–50 phút cộng {{findAll()}} nạp 2.000.000 dòng (chỉ ~12.000 dòng cần) → giữ connection/khoá suốt 40 phút và nguy cơ OOM (khoảng 1,6 GB entity cộng HashMap trên heap 2 GB). Thêm 4 major: Map chỉ giữ một dòng cho mỗi paymentId nên phí/split bị ghi đè, {{BigDecimal.equals}} sai lệch scale, {{LocalDate.now()}}/cron UTC lệch ngày và cửa sổ dữ liệu, và catch {{log.info}} và finally ghi DONE khiến lỗi im lặng vẫn commit phần đã làm. Minor: thiếu unique/idempotency, thiếu index, DONE ghi hai lần. Không approve; đề xuất ShedLock, batch keyset, Clock Asia/Ho_Chi_Minh, compareTo, FAILED/ném lỗi và unique constraint.

### Giải thích thuật ngữ cho người mới

- **Pod** là một bản sao đang chạy của ứng dụng; hệ thống có 4 pod sau load balancer giống như 4 nhân viên cùng chia việc. Request người dùng có thể rơi vào pod nào, và job định kỳ cũng chạy ở từng pod nếu không có cơ chế phối hợp.
- **{{@Scheduled}}** là annotation của Spring đặt lịch tự chạy; cron "5 17 * * * *" đọc theo thứ tự giây phút giờ ngày tháng thứ trong tuần: 17:05:00 mỗi ngày. Nếu không khai báo múi giờ, Spring dùng múi giờ mặc định của JVM/container (ở đây là UTC), nên 17:05 UTC tức 00:05 giờ Việt Nam.
- **{{@Async}}** là annotation chạy method ở thread của executor riêng thay vì thread gọi. {{@Scheduled}} chỉ thấy method trả về ngay, nên nó nghĩ job đã xong dù công việc nặng vẫn đang chạy trong background. Nếu executor đầy và queue-capacity bằng 0, run có thể bị từ chối im lặng; lỗi trong thread async thường chỉ được logger ghi, không đổi trạng thái job.
- **Transaction** (giao dịch) là nguyên tắc tất cả hoặc không có gì. Trong lúc transaction chưa kết thúc, hệ thống giữ một kết nối PostgreSQL (lấy từ HikariCP, pool tối đa 20 mỗi pod) và giữ khoá/undo cho các dòng đã sửa. Transaction 40–50 phút giữ một connection lâu và một lỗi ở phút cuối phải rollback toàn bộ.
- **HikariCP** là pool kết nối: quản lý nhiều kết nối sẵn để không phải mở lại mỗi lần. Nếu job giữ connection 40 phút, các request web phải chờ connection khác; pool cạn thì web chậm/treo.
- **Khoá dòng (row lock)** là cơ chế PostgreSQL chặn pod khác sửa/xem cùng dòng cho đến khi transaction kết thúc. **REQUIRES_NEW** là propagation của Spring: helper bắt đầu transaction mới, suspend transaction ngoài; khi helper trả về, transaction mới commit và nhả khoá ngay. Vì vậy khoá lấy trong helper không còn khi job chính bắt đầu.
- **Map** là bảng khoá–giá trị; {{put}} đè giá trị cũ theo cùng khoá. Nếu một paymentId có nhiều dòng (gốc, phí, split), chỉ dòng cuối được giữ, tổng đối soát sai dù không có lỗi.
- **BigDecimal** lưu số thập phân chính xác cho tiền. Hai giá trị 125000.00 và 125000.0 cùng số tiền nhưng khác scale (số chữ số sau dấu chấm); {{equals()}} so cả scale nên coi là khác, còn {{compareTo()}} chỉ so giá trị số học nên coi là bằng.
- **Múi giờ**: container mặc định UTC; Việt Nam là UTC+7. Giao dịch 23:30 ngày 20 giờ Việt Nam là 16:30 ngày 20 UTC, nhưng 00:30 ngày 21 VN là 17:30 ngày 20 UTC. Lấy ngày theo giờ máy chủ lệch ở biên nửa đêm và làm cửa sổ bỏ sót/đuôi.
- **Batch/keyset pagination** là chia việc lớn thành từng mẻ nhỏ và duyệt theo con trỏ khoá tăng dần (ví dụ id > lastId ORDER BY id LIMIT 5000), thay vì nạp toàn bộ. Bộ nhớ chỉ chứa một mẻ; lỗi ở mẻ sau không làm mất mẻ trước nếu mỗi mẻ một transaction.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | JobLockService 9–20 (REQUIRES_NEW), SettlementReconciliationJob 24, 58–59 | Khoá lấy bằng dòng {{job_lock}} trong helper có {{@Transactional(REQUIRES_NEW)}}; helper commit và nhả khoá dòng ngay khi trả về, trước khi job chính bắt đầu transaction dài | Cả 4 pod đều thấy "có khoá" và chạy cùng lúc, cùng tạo adjustment/đối soát cho cùng dòng: sai tiền, adjustment nhân bốn; khoá không có hiệu lực dù PR gọi tên là lock |
| Blocker | SettlementReconciliationJob 19–21, 28–53, application.yml (queue-capacity 0) | {{@Async}} khiến {{@Scheduled}} thấy job xong ngay khi trả về; executor core/max 4 với queue-capacity 0 có thể từ chối run; run dài 40–50 phút chồng lên run giờ sau và chạy tay | Hệ thống báo job xong trong khi công việc vẫn đang chạy hoặc chưa chạy; có thể mất hẳn một run, chồng lấn, không có trạng thái/duration đáng tin; monitoring không bắt được |
| Blocker | SettlementReconciliationJob 20, 32–35 | {{@Transactional}} bao cả job 40–50 phút và {{findAll()}} nạp 2.000.000 dòng (chỉ ~12.000 dòng thuộc ngày cần) cộng HashMap: ước lượng ~800 byte/entity + overhead → khoảng 1,6 GB, cộng HashMap có thể vượt heap 2 GB | Giữ một connection Hikari và vùng undo/khoá 40–50 phút; pod có thể OOM/restart, job không bao giờ chạy xong; lỗi ở cuối rollback toàn bộ, pool cạn làm web chậm |
| Major | SettlementReconciliationJob 33–35 | Map<Long, PaymentTransaction> keyed bằng paymentId, {{put}} đè dòng cũ: một payment có nhiều dòng (gốc, phí, split) chỉ còn dòng cuối | Tổng/đối soát sai dù không OOM: giao dịch phí hoặc split bị bỏ, tạo adjustment sai hoặc bỏ sót lệch thật; cần group/aggregate theo paymentId hoặc join DB |
| Major | SettlementReconciliationJob 44 | So sánh tiền bằng {{BigDecimal.equals}}: so cả scale | 125000.00 (file sao kê) vs 125000.0 (DB) bị coi lệch, sinh adjustment giả hàng loạt; kế toán ngập lệch giả và bỏ sót lệch thật; phải dùng compareTo |
| Major | SettlementReconciliationJob 18, 22 | Cron không zone (17:05 UTC = 00:05 VN) nhưng {{LocalDate.now()}} lấy UTC: ngày 20/12 17:05 UTC là 21/12 00:05 VN, trừ 1 ngày ra 19/12 thay vì 20/12; cửa sổ theo UTC bỏ sót/đuôi | Đối soát sai ngày, thiếu giao dịch cuối ngày/êm đầu ngày, reconciliation DONE cho dữ liệu sai; sát giờ khoá sổ 08:00 thì trượt tiến độ |
| Major | SettlementReconciliationJob 55–61 | catch {{Exception}} chỉ {{log.info}} getMessage() (mất stack trace), rồi finally unlock và ghi {{DONE}} kể cả lỗi; exception được nuốt trong transaction nên phần adjustment đã làm vẫn commit | Lỗi đối soát im lặng, không ai biết, vẫn có dòng DONE và adjustment một phần; kế toán tưởng đã khóa sổ, sai lệch chỉ lộ khi kiểm toán; không có FAILED/alert |
| Minor | ReconciliationService 19 | Bảng adjustments không có unique (run_date, settlement_id) và job không kiểm tra đã có adjustment | Chạy lại/manual chạy tạo adjustment trùng cho cùng ngày/dòng; tính lại tiền/danh sách điều chỉnh sai; cần unique + idempotent upsert |
| Minor | application.yml (ghi chú), SettlementReconciliationJob 53/61 | Thiếu index trên settlement_date khiến full scan và 40–50 phút; DONE được ghi cả ở dòng 53 và 61 (2 dòng run DONE), counters có thể phản ánh phần làm dở | I/O/connection pressure cao, thời gian chạy không ổn định; dữ liệu run trùng, khó audit; nên index, ghi một lần, trạng thái RUNNING/FAILED rõ ràng |

### Bản sửa đề xuất

~~~java
@Component
@RequiredArgsConstructor
public class SettlementReconciliationJob {

    private final SettlementBatchService batches;
    private final ReconciliationRunRepository runs;
    private final Clock clock;

    @Scheduled(cron = "5 17 * * * *", zone = "Asia/Ho_Chi_Minh")
    @SchedulerLock(name = "settlementReconciliation", lockAtMostFor = "PT2H", lockAtLeastFor = "PT10M")
    public void runSettlement() {
        LocalDate target = LocalDate.now(clock).minusDays(1);
        long lastId = 0;
        int matched = 0, mismatched = 0;
        try {
            while (true) {
                var batch = batches.processBatch(target, lastId, 5000);
                if (batch.processed() == 0) break;
                matched += batch.matched();
                mismatched += batch.mismatched();
                lastId = batch.lastId();
            }
            runs.save(ReconciliationRun.done(target, matched, mismatched));
        } catch (RuntimeException ex) {
            log.error("Settlement reconciliation failed for {}", target, ex);
            runs.save(ReconciliationRun.failed(target, ex.getMessage()));
            throw ex;
        }
    }
}
~~~

- **Chỉ một pod chạy bằng ShedLock**, không khoá tự viết: thêm dependency {{shedlock-spring}} và provider JDBC, bật {{@EnableSchedulerLock}}, bảng {{shedlock(name, locked_at, lock_until, locked_by)}}. {{lockAtMostFor}} phải lớn hơn thời gian chạy tối đa 40–50 phút cộng biên (PT2H), {{lockAtLeastFor}} tránh hai run liền nhau quá nhanh. ShedLock giữ khoá trên session/transaction đúng thời điểm chạy, không nhả sớm như helper REQUIRES_NEW.
- **Bỏ @Async cho job định kỳ chính** (hoặc chỉ @Async cho việc gửi cảnh báo/outbox sau khi job commit). Job chạy đồng bộ trong thread scheduler hoặc executor có kiểm soát, và phải ghi trạng thái RUNNING/FAILED/DONE; @Scheduled không được báo "xong" khi công việc còn chạy. Nếu buộc @Async, dùng executor có queue lớn, reject policy rõ ràng, chờ/đo completion và cảnh báo khi từ chối/tràn.
- **Chạy theo batch/keyset, mỗi batch một transaction riêng** ở bean khác (ví dụ 5.000 dòng, {{WHERE id > lastId ORDER BY id LIMIT 5000}}), không {{findAll()}} toàn bảng. Chỉ lọc theo ngày/khung giờ của job (ví dụ 12.000 dòng) thay vì quét 2.000.000; transaction ngắn, connection được nhả, lỗi ở mẻ sau không cuốn mẻ trước (hoặc có checkpoint để chạy lại đúng chỗ).
- **Gộp dòng theo paymentId ở tầng DB** (aggregate phí/split, hoặc join và cộng) thay vì Map {{put}} đè; nếu phải in RAM, dùng map của danh sách/dễ dàng hơn và chắc chắn cộng tất cả dòng, không chỉ dòng cuối.
- **So sánh tiền bằng {{compareTo() != 0}}**, không dùng {{equals()}}; mọi phép so sánh BigDecimal về tiền đều vậy. Nếu cần chuẩn hoá scale, hãy set scale 2 giống nhau ở đầu so sánh, nhưng {{compareTo}} là cách đúng để bỏ qua scale.
- **Múi giờ tường minh**: cron có {{zone = "Asia/Ho_Chi_Minh"}}, ngày nghiệp vụ lấy từ {{Clock}} có ZoneId đó ({{LocalDate.now(clock)}}), và lọc dữ liệu bằng mốc thời gian VN rõ ràng (bắt đầu/cuối ngày) thay vì tin vào múi giờ container. Test với Clock cố định ở biên nửa đêm.
- **Lộ lỗi**: log.error kèm stack trace, ghi run FAILED, ném lại (hoặc gửi alert) để monitoring bắt; không ghi DONE khi chưa xong; transaction riêng cho từng batch và trạng thái run ở ngoài transaction dài. Chạy lại cùng ngày phải idempotent: unique (run_date, settlement_id) và upsert/không tạo trùng.
- **Thêm index** trên {{payment_transactions(settlement_date)}} và {{acquirer_settlement_lines(settlement_date)}} (và cột join paymentId nếu cần), kiểm tra execution plan; ghi DONE một lần ở cuối thành công, counters tính từ dữ liệu đã commit/đã xử lý, và có checkpoint nếu job có thể chạy lại giữa chừng.

### Test cần thêm trước khi approve

- **Test 4 pod chạy cùng lúc**: 4 instance job dùng chung PostgreSQL (Testcontainers), kích hoạt cùng lúc; assert chỉ một pod chạy, số adjustment/đối soát đúng một lần. Test này bắt lỗi helper REQUIRES_NEW nhả khoá sớm.
- **Test REQUIRES_NEW riêng**: gọi tryLock trong một transaction dài, assert khoá đã bị nhả khi helper trả về (hoặc test behavior production: hai pod cùng pass). Nếu giữ cách làm cũ, test phải chứng minh khoá không còn hiệu lực.
- **Test @Async/tràn executor**: đặt executor đầy, kích hoạt nhiều run, assert không run bị từ chối im lặng, có cảnh báo/trạng thái; assert job không báo xong khi công việc còn chạy.
- **Test múi giờ biên**: Clock cố định 2026-12-21T00:05 Asia/Ho_Chi_Minh (2026-12-20T17:05 UTC), assert target là 2026-12-20 và cửa sổ dữ liệu đúng, không lẫn 19/12.
- **Test scale BigDecimal**: line 125000.00 vs transaction 125000.0 phải matched, không tạo adjustment; thêm case lệch thật.
- **Test lỗi giữa chừng**: ép batch thứ ba ném lỗi, assert các batch trước đã commit (hoặc checkpoint cho phép chạy lại), run FAILED, không DONE, không adjustment trùng khi chạy lại.
- **Test dữ liệu lớn/ngân sách**: nạp 2.000.000 dòng trong test riêng (hoặc benchmark), assert job chỉ đọc ~12.000 dòng, heap không tăng theo toàn bảng, execution plan dùng index, thời gian chạy trong giới hạn.
- **Test unique/idempotency**: chạy lại cùng ngày, assert không adjustment trùng; thử manual chạy khi job trước còn RUNNING.

### Cách viết comment review

- Blocker: "JobLockService.tryLock() có REQUIRES_NEW nên khoá job_lock được commit/nhả khi helper trả về, trước khi job dài bắt đầu; cả 4 pod sẽ chạy cùng. Cần ShedLock hoặc khoá giữ đúng suốt job (đã có mẫu)."
- Blocker: "@Async + @Scheduled trả về ngay, queue-capacity 0 có thể từ chối run, và job 40–50 phút chồng run giờ sau. Bỏ @Async cho job chính, ghi trạng thái và cảnh báo từ chối/tràn."
- Blocker: "@Transactional 40–50 phút + findAll() 2.000.000 dòng (chỉ ~12.000 dòng cần) giữ connection/undo và nguy cơ OOM. Chia batch 5.000 dòng, keyset, mỗi batch transaction riêng ở bean khác."
- Major: "Map<Long, PaymentTransaction> put đè dòng cũ; payment có phí/split sẽ mất dòng, đối soát sai. Cần aggregate theo paymentId hoặc join DB."
- Major: "BigDecimal.equals so scale: 125000.00 và 125000.0 bị coi lệch. Dùng compareTo != 0 cho mọi so sánh tiền."
- Major: "Cron 17:05 UTC = 00:05 VN nhưng LocalDate.now() lấy UTC, trừ 1 ngày ra 19/12 thay vì 20/12; cửa sổ lệch. Đặt zone cron và Clock Asia/Ho_Chi_Minh."
- Major: "catch log.info + finally DONE: lỗi im lặng, vẫn commit adjustment một phần và ghi DONE. Log error kèm stack trace, ghi FAILED, ném lại/alert, không DONE khi chưa xong."
- Minor: "Thiếu unique (run_date, settlement_id) và index settlement_date; DONE ghi hai dòng. Thêm unique/upsert, index, ghi DONE một lần."
- Khen phần làm tốt (tách JobLockService, có ReconciliationRun, có nhắc 2.000.000 dòng) và đề nghị pair về ShedLock/transaction dài trước khi sửa tiếp.

> Senior tip: Với job định kỳ trên nhiều pod, mình luôn kiểm tra bốn điểm: chỉ một pod chạy (ShedLock/khoá sống đủ lâu), transaction có bị kéo dài quá vài phút không (connection/undo/khoá), dữ liệu có bị nạp hết vào heap không (batch/keyset, lọc theo ngày), và lỗi có lộ ra bằng FAILED/alert không (không log.info nuốt, không ghi DONE sớm). Thêm hai thói quen: mọi mốc thời gian nghiệp vụ qua Clock có ZoneId tường minh, và mọi phép so sánh tiền dùng compareTo. Một job đối soát chạy "DONE" suốt nhiều đêm chỉ vì catch nuốt lỗi là loại sự cố nguy hiểm nhất, vì nó trông giống thành công.`,
  rubric: [
    'Chỉ ra JobLockService.tryLock() REQUIRES_NEW commit/nhả khoá job_lock khi helper trả về, trước khi job dài bắt đầu, nên cả 4 pod chạy cùng và tạo adjustment trùng; đề xuất ShedLock',
    'Chỉ ra @Async khiến @Scheduled thấy job xong ngay khi trả về, queue-capacity 0 có thể từ chối run im lặng, job dài chồng run giờ sau; đề xuất bỏ @Async cho job chính, trạng thái/alert và executor kiểm soát',
    'Chỉ ra @Transactional 40–50 phút + findAll() 2.000.000 dòng (chỉ ~12.000 dòng cần) giữ connection/undo và nguy cơ OOM; đề xuất batch/keyset, mỗi batch transaction riêng, lọc theo ngày',
    'Chỉ ra Map keyed paymentId + put đè dòng cũ làm mất dòng phí/split, đối soát sai; đề xuất aggregate theo paymentId hoặc join DB',
    'Chỉ ra BigDecimal.equals so scale (125000.00 vs 125000.0) sinh adjustment giả; đề xuất compareTo != 0',
    'Chỉ ra cron/LocalDate.now() không theo Asia/Ho_Chi_Minh nên lệch ngày (19/12 thay vì 20/12) và cửa sổ dữ liệu; đề xuất zone cron và Clock',
    'Chỉ ra catch log.info + finally DONE nuốt lỗi, commit adjustment một phần và ghi DONE giả; và thiếu unique/idempotency, thiếu index, DONE ghi hai lần; đề xuất log.error/FAILED/ném lại/alert, unique/upsert, index, ghi một lần; đề xuất test 4 pod cùng lúc, REQUIRES_NEW/async tràn, Clock biên, scale BigDecimal, lỗi giữa chừng không DONE/chạy lại không trùng, benchmark chỉ đọc 12.000 dòng'
  ],
  tags: ['code-review', 'scheduled', 'shedlock', 'distributed-lock', 'transaction', 'batch', 'pagination', 'bigdecimal', 'timezone', 'clock', 'async', 'oom', 'exception-handling', 'unique-constraint', 'index', 'pull-request'],
},
  {
  id: 'lab-review-026',
  category: 'review',
  title: 'PR "Hoàn tiền đơn hàng": self-invocation, N+1, nuốt lỗi',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Orders** của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 4 pod sau load balancer). Một dev mid mở PR thêm API hoàn tiền đơn hàng đã thanh toán: nhận orderId, hoàn tiền vào ví người mua, đánh dấu đơn REFUNDED, gửi email xác nhận. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release hôm nay; traffic cao điểm cuối năm ~500 đơn/giờ cần hoàn tiền.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (sai tiền, transaction, hiệu năng, observability) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-4102.md', lang: 'text', content: `PR #4102  feat(refund): add refund order API
Author: linh.tran   Reviewers: you, lead.hoang   Base: release/2027.01

## What
- POST /api/v1/orders/{id}/refund  (admin only)
- RefundService.refund(orderId): validate, hoàn tiền vào ví, đánh dấu REFUNDED, gửi email
- Method refundOne() có @Transactional(propagation = REQUIRES_NEW) để mỗi đơn là transaction riêng
- Unit test RefundServiceTest (Mockito) covers happy path + order not found

## Why
Product cần tool hoàn tiền cho đơn huỷ/sai sót, admin dùng qua backoffice.

## Notes
- CI: unit test mock repository, happy path + not found pass
- Tested locally với 5 đơn, all good
- Email service p99 = 1.2 s, đôi khi timeout 5 s` },
    { name: 'RefundService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class RefundService {

    private final OrderRepository orders;
    private final WalletRepository wallets;
    private final EmailClient emailClient;
    private final RefundRepository refunds;

    public void refund(Long orderId) {                                   // line 12
        Order order = orders.findById(orderId).orElseThrow();
        validate(order);
        for (OrderItem item : order.getItems()) {                        // line 15
            Wallet w = wallets.findByUserId(item.getSellerId());         // line 16
            w.debit(item.getAmount());                                   // line 17
            wallets.save(w);                                             // line 18
        }
        Wallet buyer = wallets.findByUserId(order.getBuyerId());
        buyer.credit(order.getTotalAmount());                             // line 21
        wallets.save(buyer);
        order.setStatus("REFUNDED");
        orders.save(order);
        refunds.save(new Refund(orderId, order.getTotalAmount()));        // line 25
        sendEmail(order);                                                 // line 26
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)                // line 29
    public void refundOne(Long orderId) {                                // line 30
        refund(orderId);                                                 // line 31
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    private void sendEmail(Order order) {                                 // line 35
        try {
            emailClient.send(order.getBuyerEmail(), "Don hang " + order.getId() + " da duoc hoan tien");
        } catch (Exception e) {                                          // line 38
            log.warn("email failed: {}", e.getMessage());                 // line 39
        }
    }

    private void validate(Order order) {
        if (!"PAID".equals(order.getStatus())) {                          // line 44
            throw new IllegalStateException("order not paid");
        }
    }
}

@Entity
public class Order {
    @Id private Long id;
    private String status;
    @OneToMany(fetch = FetchType.LAZY) private List<OrderItem> items;
    private Long buyerId;
    private BigDecimal totalAmount;
    // getters/setters
}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại RefundService cho đúng (transaction thật sự có hiệu lực, không N+1, email không nuốt lỗi, idempotency) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: sai tiền / mất tiền → transaction không có hiệu lực → N+1 → nuốt lỗi → idempotency → hiệu năng. @Transactional(propagation = REQUIRES_NEW) đặt ở refundOne() nhưng được gọi từ đâu? refund() gọi sendEmail() trong cùng class có đi qua proxy không?',
    'Vòng lặp gọi wallets.findByUserId() cho từng OrderItem: 1 đơn 50 item = 51 query. LAZY load items trong transaction? sendEmail() @Transactional private method được gọi trực tiếp → proxy bỏ qua → @Transactional vô hiệu.',
    'catch (Exception e) { log.warn } nuốt mọi lỗi kể cả email timeout: transaction refund đã commit nhưng email không gửi, không alert. Không có idempotency key: admin bấm 2 lần → hoàn tiền 2 lần. Không kiểm tra refund đã tồn tại.',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: @Transactional(REQUIRES_NEW) không có hiệu lực vì self-invocation (refund gọi refundOne trong cùng class không đi qua proxy), vòng lặp gọi repository trong loop (N+1: 1 đơn 50 item = 51 query), và catch (Exception) nuốt lỗi email làm mất dấu sự cố. 2 major: không có idempotency (admin bấm 2 lần → hoàn tiền 2 lần), gọi email đồng bộ trong transaction giữ connection DB. Minor: LAZY load items có thể LazyInitializationException, không kiểm tra refund đã tồn tại, không log chi tiết. Không approve; đề xuất bản sửa và test cụ thể.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Service 29-31 | @Transactional(REQUIRES_NEW) trên refundOne() nhưng refund() gọi trực tiếp trong cùng class: **self-invocation**, proxy Spring bị bỏ qua | Transaction **không có hiệu lực**: hoàn tiền + đánh dấu REFUNDED + lưu Refund không atomic; lỗi giữa chừng → tiền đã cộng nhưng đơn chưa REFUNDED, hoặc ngược lại |
| Blocker | Service 15-18 | Vòng lặp gọi wallets.findByUserId() cho từng OrderItem | **N+1**: 1 đơn 50 item = 51 query DB; ở 500 đơn/giờ peak → 25.500 query/giờ, cạn connection pool, p99 tăng vọt |
| Blocker | Service 38-39 | catch (Exception e) { log.warn } nuốt mọi lỗi kể cả email timeout | Sự cố email **không alert**, transaction refund đã commit nhưng email không gửi, không ai biết; log.warn không đủ để on-call phát hiện |
| Major | Service 12 | Không có idempotency key / không kiểm tra refund đã tồn tại | Admin bấm 2 lần hoặc retry khi timeout → **hoàn tiền 2 lần**, số dư ví buyer tăng gấp đôi |
| Major | Service 26 | Gọi email (p99 1.2 s, timeout 5 s) **trong** transaction | Giữ connection DB + lock suốt lúc chờ email; email lỗi làm rollback giao dịch đã đúng; ở peak cạn Hikari pool |
| Minor | Service 15 | LAZY load items trong transaction (có thể OK) nhưng không fetch join | Nếu transaction không có hiệu lực (blocker 1) → LazyInitializationException khi vòng lặp chạy ngoài session |
| Minor | Service 44 | validate() chỉ kiểm tra status PAID, không kiểm tra refund đã tồn tại | Không chặn hoàn tiền trùng nếu refund row đã có |

### Bản sửa đề xuất

~~~java
@Service
@RequiredArgsConstructor
public class RefundService {

    private final OrderRepository orders;
    private final WalletRepository wallets;
    private final EmailClient emailClient;
    private final RefundRepository refunds;

    @Transactional
    public void refund(Long orderId, String idempotencyKey) {              // line 12
        // Idempotency: nếu đã refund với key này → trả kết quả cũ, không làm lại
        var existing = refunds.findByIdempotencyKey(idempotencyKey);
        if (existing.isPresent()) return;

        // Fetch order + items trong 1 query (JOIN FETCH) để tránh N+1
        Order order = orders.findByIdWithItems(orderId).orElseThrow();
        validate(order);

        // Hoàn tiền cho seller: batch update thay vì loop save
        Map<Long, BigDecimal> sellerDebits = order.getItems().stream()
            .collect(Collectors.groupingBy(OrderItem::getSellerId,
                Collectors.reducing(BigDecimal.ZERO, OrderItem::getAmount, BigDecimal::add)));
        for (var e : sellerDebits.entrySet()) {
            wallets.debitByUserId(e.getKey(), e.getValue());   // UPDATE wallets SET balance = balance - ? WHERE user_id = ?
        }

        // Hoàn tiền buyer
        wallets.creditByUserId(order.getBuyerId(), order.getTotalAmount());

        order.setStatus("REFUNDED");
        orders.save(order);
        refunds.save(Refund.completed(orderId, order.getTotalAmount(), idempotencyKey));  // unique(idempotency_key)

        // Gửi email SAU commit (event listener) — không trong transaction
        events.publishEvent(new RefundCompletedEvent(order.getId()));
    }

    private void validate(Order order) {
        if (!"PAID".equals(order.getStatus())) {
            throw new IllegalStateException("order not paid, status=" + order.getStatus());
        }
        if (refunds.existsByOrderId(order.getId())) {
            throw new IllegalStateException("order already refunded");
        }
    }
}

// Listener gửi email sau commit, async, lỗi được log.error + alert
@Component
@RequiredArgsConstructor
public class RefundEmailListener {
    private final EmailClient emailClient;
    private final OrderRepository orders;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Async
    public void onRefundCompleted(RefundCompletedEvent e) {
        Order order = orders.findById(e.orderId()).orElseThrow();
        try {
            emailClient.send(order.getBuyerEmail(), "Don hang " + order.getId() + " da duoc hoan tien");
        } catch (Exception ex) {
            log.error("refund email failed for order {}: {}", e.orderId(), ex.getMessage(), ex);
            // alert / retry qua DLQ
        }
    }
}
~~~

- @Transactional đặt trên method public được gọi từ controller → đi qua proxy, transaction có hiệu lực.
- JOIN FETCH / batch update loại bỏ N+1; wallets.debitByUserId() là UPDATE trực tiếp, không load entity.
- Idempotency: header Idempotency-Key bắt buộc, cột unique(idempotency_key) chặn duplicate.
- Email: @TransactionalEventListener(AFTER_COMMIT) + @Async → gửi sau commit, lỗi không rollback tiền, được log.error + alert.
- Thay pessimistic lock bằng @Version trên Wallet nếu tranh chấp cao; admin tool thường tranh chấp thấp.

### Test cần thêm trước khi approve
- **Integration test Testcontainers PostgreSQL**: refund thành công → wallet buyer +total, wallet seller -item amount, order REFUNDED, refund row tồn tại; lỗi giữa chừng (email fail) → tiền vẫn đúng (transaction commit trước email).
- **Test idempotency**: gọi refund 2 lần cùng idempotency key → chỉ 1 dòng Refund, wallet buyer chỉ +total 1 lần.
- **Test N+1**: bật Hibernate statistics, refund đơn 50 item → verify số query ≤ 5 (không 51).
- **Test transaction rollback**: mock wallets.save throw → verify order status không đổi, refund row không tạo, buyer wallet không tăng.
- **Test admin quyền**: user thường gọi → 403.

### Cách viết comment review
- Blocker: "refundOne() có @Transactional(REQUIRES_NEW) nhưng refund() gọi trực tiếp trong cùng class → proxy không intercept → transaction không có hiệu lực. Đề xuất: đặt @Transactional trên refund() public method được controller gọi."
- Blocker: "Vòng lặp wallets.findByUserId() cho từng item → N+1 (50 item = 51 query). Đề xuất: JOIN FETCH items, batch update wallet bằng UPDATE trực tiếp."
- Blocker: "catch (Exception) { log.warn } nuốt lỗi email. Đề xuất: gửi email sau commit qua @TransactionalEventListener(AFTER_COMMIT) + @Async, log.error + alert."
- Major: "Không có idempotency key → admin bấm 2 lần hoàn tiền 2 lần. Đề xuất: header Idempotency-Key + cột unique."
- Major: "Gọi email trong transaction giữ connection DB. Đề xuất: event listener after commit."

> Senior tip: khi review code liên quan tiền, hãy tự hỏi 4 câu theo thứ tự: **transaction có thật sự có hiệu lực không (proxy intercept?), có N+1 không, có idempotent khi retry/re-click không, lỗi phụ (email/notification) có làm rollback chính không**. Gần như mọi sự cố "lệch số dư" mình từng xử lý đều rơi vào một trong bốn câu này, và unit test với Mockito không bắt được câu nào.`,
  rubric: [
    'Chỉ ra @Transactional(REQUIRES_NEW) không có hiệu lực vì self-invocation (refund gọi refundOne trong cùng class)',
    'Chỉ ra N+1: vòng lặp gọi wallets.findByUserId() cho từng OrderItem',
    'Chỉ ra catch (Exception) { log.warn } nuốt lỗi email, mất dấu sự cố',
    'Chỉ ra không có idempotency key → hoàn tiền trùng khi admin bấm 2 lần',
    'Chỉ ra gọi email đồng bộ trong transaction giữ connection DB',
    'Đề xuất bản sửa: @Transactional trên public method, JOIN FETCH + batch update, idempotency key, email sau commit qua event listener',
    'Đề xuất test: integration test Testcontainers, test idempotency, test N+1 với Hibernate statistics, test rollback, test quyền admin',
  ],
  tags: ['code-review', 'transactional', 'self-invocation', 'n-plus-one', 'exception-handling', 'idempotency', 'outbox', 'email', 'refund', 'pull-request'],
  },
  {
  id: 'lab-review-027',
  category: 'review',
  title: 'PR "Client gọi đối tác thanh toán": retry không an toàn, race HashMap, lộ thẻ',
  level: 'lead',
  scenario: `Bạn là Lead trong team **Payments** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 6 pod sau load balancer). Một dev senior mở PR client gọi đối tác thanh toán (partner) charge thẻ: retry 3 lần, cache kết quả theo orderId trong HashMap, log chi tiết request/response để debug. CI xanh (unit test pass). Partner có SLA 99.9% nhưng đôi khi chậm (p99 ~2 s) hoặc trả 5xx. Tech lead nhờ bạn review trước khi merge vào nhánh release hôm nay; expected peak ~300 charge/s.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (sai tiền, bảo mật, concurrency, resilience) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-5088.md', lang: 'text', content: `PR #5088  feat(payment): partner charge client with retry + cache
Author: an.le   Reviewers: you, lead.pham   Base: release/2027.01

## What
- PartnerClient.charge(orderId, cardNumber, amount): POST /partner/v1/charge
- Retry 3 lần với @Retryable(maxAttempts=3, backoff=1s) trên charge()
- Cache kết quả theo orderId trong HashMap<String, ChargeResult> để tránh gọi trùng
- Log request/response body (gồm cardNumber) để debug production
- Dùng Executors.newCachedThreadPool() cho async

## Why
Partner đôi khi timeout/5xx, cần retry để tăng success rate. Cache để tránh duplicate charge khi client retry.

## Notes
- CI: unit test mock partner, happy path + 5xx retry pass
- Load test local 100 TPS ok
- No timeout config yet (will add later)
- Partner docs: "retry recommended on 5xx; idempotency key optional" (không bắt buộc)` },
    { name: 'PartnerClient.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class PartnerClient {

    private final RestClient restClient = RestClient.builder()
            .baseUrl("https://api.partner.com/v1")
            .defaultHeader("Authorization", "Bearer " + System.getenv("PARTNER_SECRET"))
            .defaultHeader("Content-Type", "application/json")
            .requestFactory(new HttpComponentsClientHttpRequestFactory())
            .build();

    private final Map<String, ChargeResult> cache = new HashMap<>();   // line 16

    @Retryable(maxAttempts = 3, backoff = @Backoff(delay = 1000), retryFor = {Exception.class})  // line 18
    public ChargeResult charge(String orderId, String cardNumber, BigDecimal amount) {           // line 19
        // check-then-act cache
        if (cache.containsKey(orderId)) {                                                      // line 21
            return cache.get(orderId);                                                         // line 22
        }

        log.info("PARTNER request: orderId={} card={} amount={}", orderId, cardNumber, amount); // line 24
        log.debug("Auth header: {}", restClient.getDefaultHeaders().getFirst("Authorization")); // line 25

        ChargeResult resp = restClient.post()
                .uri("/charge")
                .body(new PartnerRequest(orderId, cardNumber, amount))
                .retrieve()
                .body(ChargeResult.class);                                                      // line 31

        cache.put(orderId, resp);                                                              // line 33
        log.info("PARTNER response: {} {}", resp.status(), resp.transactionId());
        return resp;
    }

    public CompletableFuture<ChargeResult> chargeAsync(String orderId, String cardNumber, BigDecimal amount) {
        return CompletableFuture.supplyAsync(() -> charge(orderId, cardNumber, amount), Executors.newCachedThreadPool()); // line 39
    }
}

public record PartnerRequest(String orderId, String cardNumber, BigDecimal amount) {}
public record ChargeResult(String status, String transactionId) {}` },
    { name: 'PaymentService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PartnerClient partnerClient;
    private final PaymentRepository payments;
    private final OrderRepository orders;

    @Transactional
    public PaymentResult charge(String orderId, String cardNumber, BigDecimal amount) {  // line 10
        Order order = orders.findById(orderId).orElseThrow();

        ChargeResult resp = partnerClient.charge(orderId, cardNumber, amount).join();       // line 14
        // join() block thread caller

        if (!"SUCCESS".equals(resp.status())) {
            throw new PaymentFailedException(resp.status());
        }

        payments.save(new Payment(orderId, resp.transactionId(), amount, "SUCCESS"));
        order.setStatus("PAID");
        orders.save(order);
        return new PaymentResult(orderId, "SUCCESS");
    }
}

public record PaymentResult(String paymentId, String status) {}` },
    { name: 'production.log', lang: 'text', content: `2027-01-15 14:23:01.123  INFO  payment-1  PartnerClient - PARTNER request: orderId=ORD-9912 card=4111111111111111 amount=1500000
2027-01-15 14:23:01.456  INFO  payment-2  PartnerClient - PARTNER request: orderId=ORD-9912 card=4111111111111111 amount=1500000
2027-01-15 14:23:04.789  INFO  payment-1  PartnerClient - PARTNER response: SUCCESS txId=TX-7781
2027-01-15 14:23:05.012  INFO  payment-2  PartnerClient - PARTNER response: SUCCESS txId=TX-7782
2027-01-15 14:23:05.100  INFO  payment-1  PaymentService - saved payment ORD-9912 TX-7781
2027-01-15 14:23:05.200  INFO  payment-2  PaymentService - saved payment ORD-9912 TX-7782

# DB query:
# SELECT order_id, tx_id, amount FROM payments WHERE order_id = 'ORD-9912';
#  ORD-9912 | TX-7781 | 1500000
#  ORD-9912 | TX-7782 | 1500000
# Hai dòng cùng orderId, cùng amount, timestamp cách nhau 0.2s` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại PartnerClient cho đúng (idempotency, retry chỉ khi an toàn, thread-safe cache, không log thẻ, timeout, bounded pool) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: trừ tiền 2 lần → lộ thẻ → race condition → retry không an toàn → thread pool unbounded → thiếu timeout. Log in số thẻ vi phạm PCI-DSS. HashMap không thread-safe dùng chung giữa nhiều thread → ConcurrentModificationException / mất dữ liệu.',
    'POST /charge không có idempotency key nhưng retry khi timeout: partner đã charge xong, client không nhận response, retry → charge 2 lần (production.log chứng minh). check-then-act trên HashMap: 2 thread cùng charge orderId → cả hai miss cache → gọi partner 2 lần → duplicate charge.',
    'HttpComponentsClientHttpRequestFactory mặc định không có timeout → partner chậm treo thread vô hạn. Executors.newCachedThreadPool() unbounded → OOM burst. Retry cả 4xx (400 invalid card) lãng phí.',
  ],
  answer: `**Tóm tắt:** PR có 4 blocker: retry POST không idempotent (production.log chứng minh 2 giao dịch trùng cùng orderId, timestamp cách 0.2 s), log in số thẻ đầy đủ (vi phạm PCI-DSS), check-then-act trên HashMap không thread-safe (race → duplicate charge), và @Retryable retryFor=Exception.class retry cả timeout (partner đã charge xong). 3 major: không có connect/read timeout (thread block vô hạn), Executors.newCachedThreadPool() unbounded (OOM risk), backoff cố định không jitter (thundering herd). Minor: CompletableFuture.join() block thread caller, cache không có TTL/eviction. Không approve; đề xuất bản sửa và test cụ thể.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Client 24 | log.info in **số thẻ đầy đủ** (card=4111...) | **Vi phạm PCI-DSS**: PAN ghi ra log/ELK → ai đọc log lấy được số thẻ; partner có thể từ chối hợp đồng |
| Blocker | Client 18-31 | POST /charge **không có idempotency key** nhưng @Retryable retryFor=Exception.class (kể cả timeout) | Network timeout giữa client-server: partner đã charge xong, client không nhận response, retry → **charge 2 lần** (production.log: TX-7781 và TX-7782 cùng orderId, cùng amount, cách 0.2 s) |
| Blocker | Client 16, 21-22 | check-then-act trên **HashMap** dùng chung giữa thread (không thread-safe) | 2 request cùng orderId → cả hai miss cache → gọi partner 2 lần → **duplicate charge** (HashMap còn có thể ConcurrentModificationException / mất dữ liệu) |
| Blocker | Client 25 | log.debug in **Authorization header** (Bearer secret) | Secret partner ghi ra log → lộ key, attacker gọi partner bằng key bị lộ |
| Major | Client 31 | RestClient **không config connect/read timeout** (HttpComponentsClientHttpRequestFactory mặc định -1) | Partner chậm/treo → thread caller block vô hạn, cạn Hikari pool, cascade failure toàn hệ thống |
| Major | Client 39 | Executors.newCachedThreadPool() **unbounded** | Burst traffic tạo ngàn thread → **OOM**, GC pause, CPU thrashing |
| Major | Client 18 | @Backoff(delay=1000) **cố định, không jitter** | 300 TPS * 3 retry = 900 req/s dồn lên partner đang chậm → **thundering herd**, làm partner sập tiếp |
| Minor | Client 18 | retryFor = Exception.class **retry cả 4xx** (400 invalid card, 401) | Lỗi validation/auth sai retry 3 lần vẫn fail, lãng phí resource, làm chậm caller |
| Minor | Service 14 | CompletableFuture.join() **block thread** caller (tomcat thread) | Mất ưu điểm async, vẫn cạn thread pool web khi partner chậm |
| Minor | Client 16 | Cache HashMap không có **TTL / eviction / size limit** | Memory leak khi orderId tăng vô hạn; stale result khi partner thay đổi |

### Bản sửa đề xuất

~~~java
@Service
@RequiredArgsConstructor
public class PartnerClient {

    private final RestClient restClient = RestClient.builder()
            .baseUrl("https://api.partner.com/v1")
            .defaultHeader("Content-Type", "application/json")
            .requestFactory(requestFactory())
            .build();

    // Thread-safe cache với TTL + size limit (Caffeine) thay vì HashMap
    private final Cache<String, ChargeResult> cache = Caffeine.newBuilder()
            .maximumSize(10_000)
            .expireAfterWrite(Duration.ofMinutes(5))
            .build();

    // KHÔNG retry cho POST charge vì không có idempotency key từ partner
    // Nếu partner hỗ trợ idempotency key (header Idempotency-Key = orderId) sau này,
    // tách method chargeIdempotent() riêng với @Retryable trên bean khác (proxy intercept)
    public ChargeResult charge(String orderId, String cardNumber, BigDecimal amount) {
        // atomic get-or-compute: thread-safe, không check-then-act
        return cache.get(orderId, key -> doCharge(orderId, cardNumber, amount));
    }

    private ChargeResult doCharge(String orderId, String cardNumber, BigDecimal amount) {
        // KHÔNG log số thẻ: chỉ log 4 số cuối + orderId + amount
        log.info("PARTNER request: orderId={} cardLast4={} amount={}",
                orderId, maskCard(cardNumber), amount);

        // Set Authorization per request, KHÔNG log
        return restClient.post()
                .uri("/charge")
                .header("Authorization", "Bearer " + System.getenv("PARTNER_SECRET"))
                .body(new PartnerRequest(orderId, maskCard(cardNumber), amount))  // gửi full card chỉ qua HTTPS
                .retrieve()
                .onStatus(HttpStatusCode::is5xxServerError, (request, response) -> {
                    String body = new String(response.getBody().readAllBytes(), StandardCharsets.UTF_8);
                    throw new PartnerServerException(response.getStatusCode().value(), body);
                })
                .body(ChargeResult.class);
    }

    private ClientHttpRequestFactory requestFactory() {
        HttpComponentsClientHttpRequestFactory f = new HttpComponentsClientHttpRequestFactory();
        f.setConnectTimeout(2000);   // 2s connect
        f.setReadTimeout(5000);      // 5s read (partner p99 ~2s)
        return f;
    }

    private static String maskCard(String card) {
        return card == null || card.length() < 4
                ? "****"
                : "****" + card.substring(card.length() - 4);
    }
}

public class PartnerServerException extends RuntimeException {
    private final int statusCode;
    public PartnerServerException(int statusCode, String message) {
        super("Partner error " + statusCode + ": " + message);
        this.statusCode = statusCode;
    }
    public int getStatusCode() { return statusCode; }
}
~~~

- Cache: dùng **Caffeine** (thread-safe, TTL, size limit) thay vì HashMap; {{cache.get(key, mappingFunction)}} atomic → không check-then-act, không duplicate charge.
- Retry: **không retry** POST charge vì partner không hỗ trợ idempotency key (production.log chứng minh duplicate). Nếu partner hỗ trợ header {{Idempotency-Key = orderId}} sau này → tách method riêng trên bean khác với @Retryable (proxy intercept) và retry chỉ 5xx + timeout.
- Timeout: setConnectTimeout(2000), setReadTimeout(5000) → partner chậm không treo thread vô hạn.
- Thread pool: nếu cần async → dùng **Virtual Thread** (Java 21) {{Executors.newVirtualThreadPerTaskExecutor()}} hoặc bounded ThreadPoolExecutor; không dùng newCachedThreadPool().
- Security: mask số thẻ trước khi log (chỉ 4 số cuối); set Authorization per request, không log header; tuân thủ PCI-DSS.
- Circuit Breaker: dùng Resilience4j bean riêng (class khác) nếu cần, không annotation trên method internal.
- Idempotency DB: thêm unique constraint trên (order_id, partner_tx_id) ở bảng payments để chặn duplicate ở tầng DB (defense in depth).

### Test cần thêm trước khi approve
- **Integration test Testcontainers + WireMock**: mock partner trả 200 → verify 1 charge; mock timeout → verify throw sau 5 s read timeout, **không retry** (vì không idempotent); mock 5xx → verify throw, không retry.
- **Concurrency test**: 50 thread cùng charge orderId → verify partner chỉ nhận 1 request (cache atomic), DB chỉ có 1 payment row.
- **Security test**: scan log output → không chứa full PAN, không chứa Bearer token; verify maskCard("4111111111111111") = "****1111".
- **Load test k6**: 300 TPS sustained 5 phút, partner delay 2s → verify thread pool không unbounded, không OOM, timeout đúng 5s.
- **Chaos test**: kill partner mid-request → verify caller không block > 5s, cache không lưu kết quả lỗi (partner fail → không cache), retry thủ công từ admin không duplicate (DB unique constraint chặn).

### Cách viết comment review
- Blocker: "log.info in số thẻ đầy đủ (card=4111...) → vi phạm PCI-DSS. Xóa dòng log, chỉ log 4 số cuối."
- Blocker: "log.debug in Authorization header → lộ secret. Xóa dòng log header, set header per request."
- Blocker: "POST charge không có idempotency key nhưng retry → duplicate charge (production.log chứng minh). Bỏ retry cho POST; nếu cần retry, yêu cầu partner hỗ trợ Idempotency-Key."
- Blocker: "check-then-act trên HashMap không thread-safe → race → duplicate charge. Dùng Caffeine cache.get(key, mappingFunction) atomic."
- Major: "Thiếu timeout → thread block vô hạn. Thêm setConnectTimeout(2000), setReadTimeout(5000)."
- Major: "newCachedThreadPool() unbounded → OOM. Dùng Virtual Thread (Java 21) hoặc bounded ThreadPoolExecutor."
- Major: "Backoff cố định không jitter → thundering herd. Dùng Resilience4j với exponential backoff + jitter."

> Senior tip: **REST client cho thanh toán**: 1) Luôn set timeout (connect + read). 2) Chỉ retry khi operation **idempotent** (GET, PUT, DELETE, POST có idempotency key) — POST charge không có key thì **không retry**, duplicate charge nguy hiểm hơn fail. 3) Không bao giờ log secret (header, body, thẻ). 4) Cache phải thread-safe + atomic (Caffeine/Guava), không check-then-act trên HashMap. 5) Thread pool phải bounded; Java 21+ ưu tiên Virtual Thread cho I/O bound. 6) Defense in depth: unique constraint ở DB chặn duplicate kể cả khi client bug. Mình từng xử lý sự cố partner charge trùng 2 lần vì retry timeout, mất 3 giờ reconcile, và mất hợp đồng với partner vì log in số thẻ PCI-DSS.`,
  rubric: [
    'Chỉ ra log in số thẻ đầy đủ → vi phạm PCI-DSS (blocker)',
    'Chỉ ra retry POST không idempotent (không có idempotency key) → duplicate charge, production.log chứng minh 2 giao dịch trùng',
    'Chỉ ra check-then-act trên HashMap không thread-safe → race condition → duplicate charge',
    'Chỉ ra log Authorization header → lộ secret partner (blocker)',
    'Chỉ ra thiếu connect/read timeout → thread block vô hạn, cascade failure',
    'Chỉ ra Executors.newCachedThreadPool() unbounded → OOM risk',
    'Chỉ ra backoff cố định không jitter → thundering herd',
    'Đề xuất bản sửa: Caffeine cache atomic, không retry POST không idempotent, timeout, virtual thread/bounded pool, mask thẻ, unique constraint DB',
    'Đề xuất test: integration test timeout/retry, concurrency test, security scan log, load test burst, chaos test partner down',
  ],
  tags: ['code-review', 'restclient', 'retry', 'idempotency', 'circuit-breaker', 'timeout', 'thread-pool', 'security', 'pci-dss', 'thundering-herd', 'virtual-thread', 'resilience4j', 'concurrency', 'cache', 'pull-request'],
  },

  {
    id: 'lab-review-028',
    category: 'review',
    title: 'PR "Thêm cache Redis cho trang sản phẩm"',
    level: 'senior',
    scenario: `Bạn là Senior trong team Catalog của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7, 3 pod). Một dev mid mở PR thêm cache Redis cho trang sản phẩm để giảm tải DB khi peak 2k QPS. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay.`,
    artifacts: [
      { name: 'PR-5001.md', lang: 'text', content: `PR #5001  feat(product): add Redis cache for product page
Author: hoa.le   Reviewers: you, lead.minh   Base: release/2027.01

## What
- @Cacheable trên ProductService.getProduct(id) trả Product entity
- Cache key = productId (không có locale)
- TTL chưa cấu hình (mặc định không hết hạn)
- Không evict khi cập nhật giá

## Why
Giảm tải DB khi peak 2k QPS trang sản phẩm.

## Notes
- Spring Boot 3.3, Redis 7, Java 21
- CI xanh: unit test cache hit/miss
- Product entity có quan hệ lazy với Category, Images` },
      { name: 'ProductService.java', lang: 'java', content: `@Service
public class ProductService {

    @Cacheable(value = "product", key = "#id")  // line 6
    public Product getProduct(Long id) {         // line 7
        return productRepository.findById(id).orElseThrow(); // line 8
    }

    @Cacheable(value = "product", key = "#id")  // line 11
    private Product getProductInternal(Long id) { // line 12  (private)
        return productRepository.findById(id).orElseThrow();
    }

    public Product getProductSelf(Long id) {      // line 16
        return getProductInternal(id);            // self-invocation
    }

    @CacheEvict(value = "product", key = "#id") // line 20
    public void updatePrice(Long id, BigDecimal price) { // line 21
        productRepository.updatePrice(id, price);
        // không evict các cache khác (locale, list)
    }
}` },
      { name: 'Product.java', lang: 'java', content: `@Entity
public class Product {
    @Id private Long id;
    private String name;
    private BigDecimal price;
    @ManyToOne(fetch = FetchType.LAZY)
    private Category category;        // line 8 - lazy
    @OneToMany(fetch = FetchType.LAZY)
    private List<ProductImage> images; // line 10 - lazy
    // getters/setters
}` },
    ],
    questions: [
      'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
      'Viết lại ProductService + cache config cho đúng (public method, key có locale, TTL, evict, DTO thay entity, Jackson) và giải thích lựa chọn.',
      'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
    ],
    hints: [
      'Đọc theo thứ tự rủi ro: cache entity lazy → LazyInitializationException khi đọc từ cache; self-invocation → @Cacheable không có hiệu lực; key thiếu locale → trả nhầm ngôn ngữ; không TTL → dữ liệu cũ mãi; không evict → giá cũ.',
      '@Cacheable chỉ có hiệu lực khi gọi qua proxy Spring (public method của bean khác). Cache entity JPA có lazy field → khi serialize/deserialize Redis mất session → LazyInitializationException. Nên cache DTO đã materialize.',
      'Key phải bao gồm mọi tham số ảnh hưởng kết quả (id + locale). TTL bắt buộc để dữ liệu cũ không sống mãi. Evict phải bao phủ mọi thao tác thay đổi (update price, update name, delete).',
    ],
    answer: `**Tóm tắt:** PR có 3 blocker làm cache không chạy hoặc trả sai dữ liệu: @Cacheable đặt trên method private và gọi tự trong cùng class (self-invocation) nên annotation bị Spring bỏ qua, khoá cache chỉ có productId thiếu locale nên người dùng từng ngôn ngữ nhận nhầm bản dịch, và cache thẳng entity JPA có quan hệ lazy gây LazyInitializationException khi đọc lại từ Redis. Có 3 major: chưa cấu hình TTL nên dữ liệu cũ sống mãi, không evict khi cập nhật giá nên khách thấy giá cũ, và Jackson serialize vòng lặp hai chiều entity gây StackOverflowError. Minor: cache entity thay vì DTO phẳng. Không approve; đề xuất bản sửa và test cụ thể.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ProductService 6–9 | @Cacheable trên method **private** getProductInternal, và getProductSelf gọi getProductInternal trong cùng class (self-invocation): lời gọi không qua proxy Spring nên annotation bị bỏ qua | Cache không bao giờ hoạt động, mọi request vẫn đánh PostgreSQL, PR không đạt mục tiêu giảm tải DB |
| Blocker | ProductService 6 | Khoá cache chỉ là #id, **thiếu locale** trong khi tên sản phẩm phụ thuộc ngôn ngữ | Người dùng mở trang tiếng Anh trước thì bản tiếng Anh được cache; người dùng tiếng Việt vào sau nhận tên tiếng Anh (và ngược lại) — hiển thị sai ngôn ngữ hàng loạt |
| Blocker | Product.java 8, 10 | Cache thẳng entity JPA có quan hệ LAZY (category, images): khi đọc lại từ Redis không còn Hibernate session đang mở | Truy cập quan hệ lazy ngoài session ném LazyInitializationException, trang sản phẩm trả 500 dù CSDL vẫn bình thường |
| Major | PR-5001 notes | Chưa cấu hình TTL: mục cache **không bao giờ hết hạn** | Ngay cả khi có nơi xoá sót, dữ liệu cũ sống mãi; bộ nhớ Redis phình và sai lệch kéo dài không có điểm dừng |
| Major | ProductService 20–21 | updatePrice đổi giá trong CSDL nhưng **không evict cache** (thiếu @CacheEvict hoặc xoá thủ công) | Khách tiếp tục thấy giá cũ sau khuyến mãi: đơn hàng theo giá cũ, tranh chấp và thiệt hại tiền trực tiếp |
| Major | Product.java 8–10 | Quan hệ hai chiều Product ↔ Category/Images không có @JsonIgnore hay DTO | Jackson serialize vòng lặp vô hạn cho đến StackOverflowError; request tốn CPU, bộ nhớ phình, pod có thể bị giết |
| Minor | ProductService | Cache entity thay vì DTO phẳng | Entity bị thay đổi cấu trúc tuỳ ngữ cảnh; caller sửa danh sách liên quan sẽ làm bẩn dữ liệu dùng chung — DTO bất biến tránh được |

### Bản sửa đề xuất

~~~java
public record ProductView(Long id, String name, BigDecimal price, String currency, String localeTag) {}

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository products;
    private final CacheManager cacheManager;

    @Cacheable(value = "product-v2", key = "#localeTag + ':' + #id")
    public ProductView getProduct(Long id, String localeTag) {
        Product p = products.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));
        return new ProductView(p.getId(), p.getName(localeTag), p.getPrice(), p.getCurrency(), localeTag);
    }

    @CacheEvict(value = "product-v2", key = "#localeTag + ':' + #id")
    @Transactional
    public void updatePrice(Long id, BigDecimal price, String localeTag) {
        Product p = products.findById(id).orElseThrow();
        p.setPrice(price);
        products.save(p);
        // evict sau khi transaction commit (dùng TransactionSynchronization.afterCommit) để không xoá giá cũ trước khi commit
    }
}
~~~

- @Cacheable đặt trên method **public** của bean gọi từ bên ngoài, đi qua proxy Spring. Nếu buộc gọi nội bộ, tách method cache sang bean khác.
- Khoá cache phải chứa mọi tham số làm thay đổi kết quả: productId cộng localeTag. Thiếu một tham số là hai người dùng khác dùng chung một bản sao.
- Cache DTO record bất biến, không quan hệ hai chiều, không LAZY: serialize an toàn bằng Jackson, đọc từ Redis không cần Hibernate session.
- Thêm bean RedisCacheManager đặt TTL (ví dụ 10 phút) làm chốt an toàn cuối: kể cả quên xoá ở một đường ghi, dữ liệu cũ tự hết hạn.
- updatePrice phải evict mọi biến thể locale của sản phẩm sau khi lưu DB (hoặc xoá toàn bộ cache product khi đổi giá hàng loạt). Thứ tự đúng là lưu DB trước, xoá cache sau; các request tiếp theo nạp giá mới.
- Đăng ký CacheErrorHandler bỏ qua lỗi Redis (log cảnh báo rồi đọc trực tiếp PostgreSQL) để cache hỏng không làm sập trang.

### Test cần thêm trước khi approve

- **Integration test với Redis thật (Testcontainers)**: gọi getProduct() hai lần cùng id và locale, đếm số lần repository bị gọi — phải đúng 1 lần ở lần đầu, lần hai lấy từ cache. Test này bắt được lỗi private/self-invocation mà unit test mock không bắt được.
- **Test locale**: gọi với vi-VN rồi en-US cho cùng sản phẩm, assert hai tên khác nhau và repository bị gọi 2 lần (hai khoá cache khác nhau).
- **Test đổi giá**: cache giá cũ, gọi updatePrice(), gọi lại getProduct() — phải thấy giá mới, không phải giá cũ.
- **Test serialize**: serialize DTO bằng đúng cấu hình Jackson của Redis và đọc lại, assert không StackOverflowError và không LazyInitializationException.
- **Test TTL**: đặt TTL ngắn (1 giây) trong test, chờ hết hạn, assert lần gọi tiếp theo đọc lại từ DB.
- **Test Redis down**: dừng Redis tạm thời, assert getProduct() vẫn trả dữ liệu đúng từ PostgreSQL (chậm hơn nhưng không lỗi 500).

### Cách viết comment review

- Blocker: "getProductInternal là private và được getProductSelf gọi cùng class nên @Cacheable không qua proxy, cache không bao giờ chạy. Đặt @Cacheable trên method public getProduct() như bản sửa."
- Blocker: "Key hiện tại chỉ có id, thiếu locale: user en vào trước thì user vi nhận tên tiếng Anh. Đề xuất key gồm locale như bản sửa."
- Blocker: "Cache entity có quan hệ LAZY và vòng lặp hai chiều: đọc từ Redis không còn session, Jackson đi vòng Product → Category/Images. Đề xuất cache DTO record phẳng như bản sửa."
- Blocker: "updatePrice không evict cache nên khách thấy giá cũ vô thời hạn. Thêm evict mọi locale sau khi lưu DB (đã có mẫu code)."
- Major: "Chưa đặt TTL nên mục cache không hết hạn. Thêm bean RedisCacheManager với entryTtl khoảng 10 phút."
- Khen phần làm tốt (validate cấu trúc, tách method rõ ràng) và đề nghị pair 20 phút về cơ chế proxy của Spring Cache trước khi sửa tiếp.

> Senior tip: Khi review bất kỳ PR nào gắn @Cacheable, mình kiểm tra 4 điểm theo thứ tự: annotation có qua proxy không (method public, không self-invocation), khoá có đủ mọi tham số ảnh hưởng kết quả không, giá trị cache là DTO phẳng hay entity dính LAZY/vòng lặp, và đường ghi có evict kèm TTL làm chốt an toàn không. Phần lớn sự cố cache trên production mình xử lý (sai ngôn ngữ, sai giá, lỗi 500 lúc nửa đêm) đều nằm trong một trong bốn điểm này — và unit test mock repository hầu như không bắt được điểm nào.`,
    rubric: [
      'Chỉ ra @Cacheable trên method private/self-invocation không có hiệu lực (proxy bị bypass)',
      'Chỉ ra cache entity JPA lazy gây LazyInitializationException khi đọc từ cache (mất session)',
      'Chỉ ra cache key thiếu locale → trả nhầm ngôn ngữ',
      'Chỉ ra không TTL → dữ liệu cũ sống mãi',
      'Chỉ ra không evict khi update giá → trả giá cũ',
      'Chỉ ra Jackson serialize vòng lặp entity (Product ↔ Category)',
      'Đề xuất bản sửa: cache DTO materialized, key có locale, TTL, evict đầy đủ, @Cacheable trên public method của bean',
      'Đề xuất test: integration test cache hit/miss, lazy init, locale, evict, TTL',
    ],
    tags: ['code-review', 'cache', 'redis', 'spring-cache', 'lazy-initialization', 'self-invocation', 'jackson', 'ttl', 'evict', 'pull-request'],
  },
  {
    id: 'lab-review-029',
    category: 'review',
    title: 'PR "Job đối soát cuối ngày bằng @Scheduled"',
    level: 'senior',
    scenario: `Bạn là Senior trong team Finance của một công ty ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod sau load balancer). Một dev mid mở PR thêm job đối soát giao dịch cuối ngày bằng @Scheduled chạy lúc 00:00. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; job xử lý ~2 triệu giao dịch, chạy ~40 phút.`,
    artifacts: [
      { name: 'PR-6001.md', lang: 'text', content: `PR #6001  feat(recon): add daily reconciliation job with @Scheduled
Author: tien.nguyen   Reviewers: you, lead.hoang   Base: release/2027.01

## What
- @Scheduled(cron = "0 0 0 * * *") chạy ReconciliationJob.run()
- findAll() nạp toàn bộ 2 triệu giao dịch vào heap
- @Transactional trên run() bao cả job
- So sánh số tiền bằng BigDecimal.equals
- LocalDateTime.now() không theo múi giờ
- Catch exception chỉ log.info

## Why
Đối soát giao dịch cuối ngày với đối tác.

## Notes
- Spring Boot 3.3, Java 21, 3 pod
- CI xanh: unit test happy path
- Job chạy ~40 phút, ~2 triệu dòng` },
      { name: 'ReconciliationJob.java', lang: 'java', content: `@Component
public class ReconciliationJob {

    @Scheduled(cron = "0 0 0 * * *")  // line 5 - chạy trên cả 3 pod
    @Transactional                    // line 6 - bao cả job
    public void run() {               // line 7
        List<Transaction> all = transactionRepository.findAll(); // line 8 - 2 triệu dòng
        for (Transaction t : all) {
            BigDecimal expected = partnerClient.getAmount(t.getId()); // line 10
            if (!t.getAmount().equals(expected)) { // line 11 - BigDecimal.equals so cả scale
                log.info("Lệch: {} {} {}", t.getId(), t.getAmount(), expected); // line 12
            }
        }
        log.info("Xong đối soát");
    }

    private BigDecimal partnerClientGetAmount(Long id) { return BigDecimal.ZERO; }
}` },
    ],
    questions: [
      'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
      'Viết lại ReconciliationJob cho đúng (ShedLock, streaming, transaction nhỏ, BigDecimal.compareTo, timezone, error handling) và giải thích lựa chọn.',
      'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
    ],
    hints: [
      'Đọc theo thứ tự rủi ro: chạy trên 3 pod → duplicate job → dữ liệu lệch; findAll 2 triệu dòng → OOM; transaction 40 phút → lock/replica lag; BigDecimal.equals → so scale sai; LocalDateTime.now() → sai múi giờ; nuốt exception → job "thành công" dù lỗi.',
      'ShedLock dùng DB lock để đảm bảo chỉ 1 pod chạy job. Streaming với fetch size + keyset pagination không nạp hết vào heap. Transaction nhỏ mỗi batch (REQUIRES_NEW) để không giữ lock lâu.',
      'BigDecimal.equals so cả scale: 1.00 != 1.0 → false negative. Dùng compareTo == 0. LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh")) để đúng múi giờ. Exception phải log.error + alert + retry, không nuốt.',
    ],
    answer: `**Tóm tắt:** PR có 3 blocker: job chạy trên cả 3 pod (duplicate, dữ liệu lệch), findAll() 2 triệu dòng vào heap (OOM), transaction bao cả job 40 phút (lock/replica lag). 3 major: BigDecimal.equals so scale (sai lệch), LocalDateTime.now() không theo múi giờ (chạy sai ngày), nuốt exception chỉ log.info (job "thành công" dù lỗi). Minor: không có retry/idempotency. Không approve; đề xuất bản sửa và test cụ thể.`,
    rubric: [
      'Chỉ ra @Scheduled chạy trên cả 3 pod → duplicate job, dữ liệu lệch',
      'Chỉ ra findAll() 2 triệu dòng vào heap → OOM',
      'Chỉ ra @Transactional bao cả job 40 phút → lock/replica lag/WAL',
      'Chỉ ra BigDecimal.equals so cả scale → false negative lệch',
      'Chỉ ra LocalDateTime.now() không theo múi giờ Asia/Ho_Chi_Minh → chạy sai ngày',
      'Chỉ ra catch exception chỉ log.info → nuốt lỗi, job "thành công"',
      'Đề xuất bản sửa: ShedLock, streaming batch, transaction nhỏ, BigDecimal.compareTo, timezone, error handling + alert',
      'Đề xuất test: integration test ShedLock, OOM profile, timezone, BigDecimal scale, error handling',
    ],
    tags: ['code-review', 'scheduled', 'shedlock', 'batch', 'transaction', 'bigdecimal', 'timezone', 'error-handling', 'oom', 'pull-request'],
  },
  {
    id: 'lab-review-030',
    category: 'review',
    title: 'PR "Consumer Kafka xử lý sự kiện thanh toán"',
    level: 'senior',
    scenario: `Bạn là Senior trong team Payment của một công ty ví điện tử (Spring Boot 3.3, Java 21, Kafka 3.6, PostgreSQL 15, 3 pod). Một dev mid mở PR thêm consumer Kafka xử lý sự kiện PaymentCompleted để cập nhật số dư và gửi thông báo. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; throughput dự kiến ~500 msg/s peak.`,
    artifacts: [
      { name: 'PR-7001.md', lang: 'text', content: `PR #7001  feat(payment): add Kafka consumer for PaymentCompleted
Author: nam.tran   Reviewers: you, lead.hoang   Base: release/2027.01

## What
- @KafkaListener trên PaymentConsumer.handle(PaymentCompletedEvent)
- enable.auto.commit = true (đặt trong PR)
- Xử lý async bằng @Async trong listener
- Gọi REST sang notification-service đồng bộ 2s/msg
- catch (Exception e) { log.warn("skip"); } — bỏ qua, không DLT
- Log event chứa pan (số thẻ) để debug

## Why
Cập nhật số dư và gửi thông báo khi thanh toán hoàn tất.

## Notes
- Spring Boot 3.3, Java 21, Kafka 3.6, 3 pod
- CI xanh: unit test happy path
- Throughput peak ~500 msg/s` },
      { name: 'PaymentConsumer.java', lang: 'java', content: `@Component
public class PaymentConsumer {

    @KafkaListener(topics = "payment.completed", groupId = "payment-svc")  // line 4
    public void handle(PaymentCompletedEvent e) {                          // line 5
        log.info("recv pan={} amount={}", e.getPan(), e.getAmount());       // line 6 - PII
        CompletableFuture.runAsync(() -> walletService.credit(e));          // line 7 - async
        notificationClient.send(e);                                        // line 8 - REST 2s
    }

    @KafkaListener(topics = "payment.completed", groupId = "payment-svc")  // line 11
    public void handle2(PaymentCompletedEvent e) {                        // line 12
        try {
            walletService.credit(e);
        } catch (Exception ex) {
            log.warn("skip {}", e.getId());                                // line 16 - nuốt lỗi
        }
    }
}` },
      { name: 'application.yml', lang: 'yaml', content: `spring:
  kafka:
    consumer:
      enable-auto-commit: true          # line 4
      max-poll-interval-ms: 300000     # line 5 - 5 phút
    listener:
      ack-mode: batch                   # line 7
    properties:
      spring.json.trusted.packages: '*'  # line 9` },
    ],
    questions: [
      'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
      'Viết lại PaymentConsumer cho đúng (manual ack, idempotent, DLT, REST async/breaker, không PII) và giải thích lựa chọn.',
      'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
    ],
    hints: [
      'Đọc theo thứ tự rủi ro: auto.commit=true + xử lý async → commit offset trước khi xử lý xong → crash mất message; REST đồng bộ 2s/msg; mặc định một poll batch tới 500 tin nên tới ~1.000 giây xử lý một batch, vượt max.poll.interval.ms 300 giây → rebalance liên tục; catch Exception nuốt lỗi → không DLT, dữ liệu lệch; log PAN → vi phạm PCI-DSS.',
      'enable.auto.commit phải false, ack thủ công sau khi xử lý xong (record ack-mode). Xử lý phải đồng bộ trong listener hoặc dùng consumer thread pool; không @Async trong listener vì offset commit và concurrency.',
      'Idempotency: credit theo event id với UNIQUE constraint / dedup table. REST notification phải có timeout + circuit breaker, không chặn consumer thread. Lỗi không retry được → gửi DLT. Log chỉ event id, không PAN.',
    ],
    answer: `**Tóm tắt:** PR có 3 blocker: enable.auto.commit=true kết hợp xử lý async làm commit offset trước khi xử lý xong → crash mất message; gọi REST đồng bộ 2s/msg vượt max.poll.interval.ms → consumer bị kick khỏi group, rebalance liên tục, lag tăng; catch Exception rồi bỏ qua không gửi DLT → message lỗi bị nuốt, số dư lệch. Major: không idempotent → redeliver nhân đôi số dư; log PAN vi phạm PCI-DSS. Minor: trusted.packages='*' không an toàn. Không approve; đề xuất bản sửa và test cụ thể.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | application.yml 4 | enable.auto.commit=true + xử lý async: offset được commit trước khi xử lý xong | Crash giữa chừng → message đã commit nhưng chưa xử lý → mất giao dịch, số dư không cập nhật, không có cách khôi phục |
| Blocker | PaymentConsumer 8 | REST đồng bộ 2s/msg; mặc định một poll batch tới 500 tin → tới ~1.000 giây xử lý một batch, vượt max.poll.interval.ms 300 giây | Consumer bị coi là chết, rebalance liên tục, throughput sụp, lag Kafka tăng không kiểm soát, có thể mất partition assignment |
| Blocker | PaymentConsumer 16 | catch (Exception) rồi log.warn "skip" — không retry, không DLT | Message lỗi bị nuốt vĩnh viễn; số dư lệch với đối tác, phát hiện muộn khi đối soát |
| Major | PaymentConsumer 7 | @Async trong listener: xử lý không đồng bộ với offset commit | Race giữa commit và xử lý; khó đảm bảo at-least-once; exception trong async thread không được Kafka biết |
| Major | PaymentConsumer 6 | Log PAN (số thẻ) để debug | Vi phạm PCI-DSS, rò rỉ dữ liệu nhạy cảm vào log/ELK; có thể bị phạt và mất chứng chỉ |
| Major | PaymentConsumer handle2 | Không idempotent: credit trực tiếp theo event | Redeliver (rebalance, retry) nhân đôi số dư; không có dedup theo event id |
| Minor | application.yml 9 | spring.json.trusted.packages='*' | Deserialization gadget attack nếu Kafka bị xâm nhập; nên whitelist package cụ thể |

### Bản sửa đề xuất

~~~java
@RequiredArgsConstructor
public class PaymentConsumer {

    private final WalletService walletService;
    private final NotificationClient notificationClient;
    private final ProcessedEventRepository processed;

    @KafkaListener(topics = "payment.completed", groupId = "payment-svc",
                   containerFactory = "manualAckFactory")
    public void handle(ConsumerRecord<String, PaymentCompletedEvent> record,
                       Acknowledgment ack) {
        PaymentCompletedEvent e = record.value();
        try {
            if (processed.existsById(e.getEventId())) { ack.acknowledge(); return; } // idempotent
            walletService.credit(e);                       // đồng bộ, transactional
            notificationClient.sendAsync(e);                // async + timeout + breaker, không chặn
            processed.save(new ProcessedEvent(e.getEventId()));
            ack.acknowledge();                             // ack sau khi xong
        } catch (Exception ex) {
            // phân loại retryable/non-retryable; non-retryable → DLT qua DefaultErrorHandler + DeadLetterPublishingRecoverer
            throw ex;
        }
    }
}
~~~

- enable.auto.commit=false, ack-mode=manual; ack chỉ sau khi xử lý và lưu dedup thành công → at-least-once, không mất message.
- Xử lý đồng bộ trong listener thread; không @Async trong listener. Nếu cần parallelism, tăng concurrency của container (setConcurrency) thay vì async.
- Idempotency qua bảng processed_event với PK event_id (UNIQUE); credit và insert dedup phải cùng transaction (hoặc credit dùng event id làm key) để redeliver không trùng.
- REST notification phải có timeout ngắn + circuit breaker (Resilience4j) và retry; nếu fail, không chặn ack credit (tách luồng notification) hoặc retry qua DLT.
- Lỗi tạm thời (DB timeout) → retry với backoff; lỗi không retry (validation) → DLT. Cấu hình DefaultErrorHandler với DeadLetterPublishingRecoverer.
- Log chỉ event id và amount, không PAN; masking PAN ở serializer nếu cần debug.

### Test cần thêm trước khi approve

- **Integration test với Testcontainers Kafka**: publish 1 event, assert wallet credit đúng 1 lần và ack committed; kill consumer giữa chừng, restart, assert không mất và không nhân đôi.
- **Test idempotency**: publish cùng event 2 lần, assert credit chỉ 1 lần.
- **Test DLT**: publish event với amount âm (non-retryable), assert message xuất hiện trong topic DLT và consumer không crash.
- **Test REST timeout**: mock notification-service sleep 5s, assert consumer thread không bị block quá timeout và credit vẫn commit.
- **Test PII**: assert log output không chứa PAN (regex check).
- **Test trusted packages**: assert config chỉ chứa package cụ thể.

### Cách viết comment review

- Blocker: "enable.auto.commit=true + @Async: offset commit trước khi xử lý xong → crash mất message. Tắt auto-commit, ack thủ công sau khi xong như bản sửa."
- Blocker: "REST đồng bộ 2s/msg vượt max.poll.interval.ms → rebalance liên tục. Tách notification async + circuit breaker, không chặn listener thread."
- Blocker: "catch Exception rồi skip → nuốt lỗi, không DLT. Phân loại retryable/non-retryable, gửi non-retryable sang DLT."
- Major: "Không idempotent → redeliver nhân đôi số dư. Thêm dedup table theo event id."
- Major: "Log PAN vi phạm PCI-DSS. Chỉ log event id."
- Khen tách method rõ và đề nghị pair 30 phút về Kafka consumer best practices.

> Senior tip: Khi review consumer Kafka, mình kiểm tra 4 điểm: commit mode (manual ack sau xử lý), thời gian xử lý mỗi message so với max.poll.interval.ms, idempotency theo event id, và error handling có DLT không. 90% sự cố production với Kafka (mất message, nhân đôi, lag) đều nằm trong 4 điểm này.`,
    rubric: [
      'Chỉ ra enable.auto.commit=true + async → commit trước xử lý → mất message khi crash',
      'Chỉ ra REST đồng bộ 2s/msg vượt max.poll.interval.ms → rebalance liên tục',
      'Chỉ ra catch Exception rồi skip → nuốt lỗi, không DLT',
      'Chỉ ra không idempotent → redeliver nhân đôi số dư',
      'Chỉ ra log PAN vi phạm PCI-DSS',
      'Đề xuất bản sửa: manual ack, idempotency, DLT, REST async/breaker, không PII',
      'Đề xuất test: integration test ack/idempotency/ DLT/timeout/PII',
    ],
    tags: ['code-review', 'kafka', 'consumer', 'idempotency', 'dlq', 'pci-dss', 'circuit-breaker', 'pull-request'],
  },
  {
    id: 'lab-review-031',
    category: 'review',
    title: 'PR "API tìm kiếm khách hàng cho back-office"',
    level: 'senior',
    scenario: `Bạn là Senior trong team Customer của một ngân hàng (Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod). Một dev mid mở PR thêm API tìm kiếm khách hàng cho back-office để nhân viên tra cứu. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; bảng customers có ~300k dòng.`,
    artifacts: [
      { name: 'PR-8001.md', lang: 'text', content: `PR #8001  feat(customer): add search API for back-office
Author: lan.pham   Reviewers: you, lead.minh   Base: release/2027.01

## What
- GET /api/customers/search?name=&sort=&page=
- JPQL: "select c from Customer c where c.name like :name order by " + sort
- Trả entity Customer ra JSON (không map DTO); trong controller duyệt từng khách để nạp address (N+1)
- Trả List<Customer> (entity) → JSON có passwordHash
- Không phân trang: trả toàn bộ kết quả
- @PreAuthorize("hasRole('EMPLOYEE')") — thiếu kiểm tra chi nhánh

## Why
Nhân viên back-office cần tra cứu khách hàng.

## Notes
- Spring Boot 3.3, Java 21, PostgreSQL 15
- CI xanh: unit test happy path
- Bảng customers ~300k dòng` },
      { name: 'CustomerController.java', lang: 'java', content: `@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    @GetMapping("/search")                                    // line 5
    @PreAuthorize("hasRole('EMPLOYEE')")                      // line 6
    public List<Customer> search(@RequestParam String name,   // line 7
                                 @RequestParam String sort,   // line 8
                                 @RequestParam int page) {     // line 9
        List<Customer> all = customerRepository.search(name, sort); // line 10
        for (Customer c : all) {
            c.setAddress(addressRepository.findByCustomerId(c.getId())); // line 12 - N+1
        }
        return all;                                           // line 14 - entity ra JSON
    }
}` },
      { name: 'CustomerRepository.java', lang: 'java', content: `@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {

    @Query("select c from Customer c where c.name like :name order by " + sort) // line 4 - JPQL injection
    List<Customer> search(@Param("name") String name, @Param("sort") String sort);
}` },
    ],
    questions: [
      'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
      'Viết lại search API cho đúng (parameterized sort, Pageable, DTO không passwordHash, branch scoping) và giải thích lựa chọn.',
      'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
    ],
    hints: [
      'Đọc theo thứ tự rủi ro: Nối chuỗi sort vào JPQL → JPQL injection (lỗi injection, query bị phá/không parse), drop table không chạy như SQL nhưng vẫn phải chặn; @PreAuthorize chỉ role EMPLOYEE, không kiểm tra chi nhánh → nhân viên chi nhánh A xem khách chi nhánh B; trả entity có passwordHash → rò rỉ credential; không phân trang → 300k dòng vào heap → OOM/latency; N+1 address → 300k query.',
      'Sort phải whitelist (enum) hoặc dùng Sort.Order với property đã validate; không bao giờ nối chuỗi vào JPQL/SQL. Phân trang bằng Pageable + Page<T>, trả Page<CustomerView> DTO.',
      'DTO phải loại bỏ passwordHash và các field nhạy cảm; branch scoping: filter theo branchId của user đang đăng nhập (lấy từ SecurityContext), không tin tham số client. JOIN FETCH address trong một query để tránh N+1.',
    ],
    answer: `**Tóm tắt:** PR có 3 blocker: JPQL injection qua tham số sort nối chuỗi vào JPQL (lỗi injection, query bị phá/không parse; tuyệt đối không nối chuỗi); @PreAuthorize chỉ kiểm tra role EMPLOYEE, không kiểm tra chi nhánh → nhân viên chi nhánh A xem được khách chi nhánh B (rò rỉ dữ liệu giữa chi nhánh); trả entity Customer ra JSON bao gồm passwordHash → rò rỉ credential. Major: không phân trang trả 300k dòng → OOM/latency; N+1 query address (300k query); sort không validate. Minor: page int không validate, name like không escape wildcard. Không approve; đề xuất bản sửa và test cụ thể.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | CustomerRepository 4 | JPQL nối chuỗi "sort" từ tham số request vào order by | JPQL injection (lỗi injection, nối vào JPQL chứ không phải SQL thuần): dữ liệu client lọt vào cú pháp JPQL, query có thể bị phá/không parse và có thể khai thác theo provider; tuyệt đối không nối chuỗi |
| Blocker | CustomerController 6 | @PreAuthorize chỉ hasRole('EMPLOYEE'), không kiểm tra chi nhánh | Nhân viên chi nhánh A tra cứu và xem khách chi nhánh B → rò rỉ dữ liệu giữa chi nhánh, vi phạm phân quyền theo tổ chức |
| Blocker | CustomerController 14 | Trả List<Customer> entity → Jackson serialize passwordHash (và các field nhạy cảm) | Rò rỉ passwordHash (dù hash) và metadata nhạy cảm ra client; vi phạm nguyên tắc least exposure |
| Major | CustomerController 10 | Không phân trang, trả toàn bộ kết quả | 300k dòng vào heap → OOM/latency cao, response MB, pod bị giết khi peak |
| Major | CustomerController 12 | N+1: findByCustomerId per row trong vòng lặp | 300k query address → DB quá tải, latency kéo dài, connection pool cạn |
| Major | CustomerRepository 4 | sort không validate/whitelist | Ngoài injection, cho phép sort theo field không index → full sort 300k dòng, latency cao |
| Minor | CustomerController 7-9 | name like không escape %/_; page int không validate | Wildcard injection làm trả quá nhiều; page âm/lớn gây lỗi hoặc bypass; cần validate |

### Bản sửa đề xuất

~~~java
public record CustomerView(Long id, String name, String email, String phone, String branchCode) {}

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerService service;

    @GetMapping("/search")
    @PreAuthorize("hasRole('EMPLOYEE')")
    public Page<CustomerView> search(@RequestParam(defaultValue = "") String name,
                                    @RequestParam(defaultValue = "name") String sort,
                                    @RequestParam(defaultValue = "0") @Min(0) int page,
                                    @AuthenticationPrincipal Jwt jwt) {
        String branch = jwt.getClaimAsString("branch");   // branch scoping từ token
        return service.search(name, sort, page, branch);
    }
}

@Service
@RequiredArgsConstructor
public class CustomerService {
    private final CustomerRepository repo;

    public Page<CustomerView> search(String name, String sort, int page, String branch) {
        Sort s = Sort.by(whitelistSort(sort));             // validate sort
        Pageable pg = PageRequest.of(page, 50, s);
        String like = "%" + escapeLike(name) + "%";
        return repo.search(like, branch, pg).map(this::toView);
    }
    private Sort.Order whitelistSort(String s) {
        return switch (s) {
            case "name" -> Sort.Order.asc("name");
            case "createdAt" -> Sort.Order.desc("createdAt");
            default -> Sort.Order.asc("name");
        };
    }
    private String escapeLike(String s) { return s.replace("%","\\%").replace("_","\\_"); }
    private CustomerView toView(Customer c) { return new CustomerView(c.getId(), c.getName(), c.getEmail(), c.getPhone(), c.getBranchCode()); }
}

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {
    @Query("select c from Customer c left join fetch c.address where c.branchCode = :branch and c.name like :name escape '\\'")
    Page<Customer> search(@Param("name") String name, @Param("branch") String branch, Pageable pg);
}
~~~

- Sort whitelist bằng switch → không injection, chỉ field đã index.
- Phân trang Pageable size 50 → bounded memory, response nhỏ.
- DTO record loại bỏ passwordHash và các field nhạy cảm.
- Branch scoping từ JWT claim, không tin tham số client → không cross-branch.
- JOIN FETCH address trong một query → không N+1.
- escape like wildcard để tránh trả quá nhiều.

### Test cần thêm trước khi approve

- **Security test**: user branch A gọi API với param branch=B → vẫn chỉ thấy branch A (assert không cross-branch).
- **Injection test**: sort="name; drop table customer" → phải trả 400 hoặc dùng default sort, không có ký tự client nào lọt vào JPQL.
- **Pagination test**: 300k dòng, page 0 size 50 → trả đúng 50, totalElements=300k.
- **N+1 test**: bật show-sql, assert số query = 1 cho search (không N+1).
- **PII test**: assert response JSON không chứa passwordHash field.
- **Validation test**: page=-1 → 400; name chứa % → escape đúng.

### Cách viết comment review

- Blocker: "JPQL nối chuỗi sort từ request → JPQL injection (lỗi injection). Whitelist sort như bản sửa."
- Blocker: "@PreAuthorize chỉ role, không branch → cross-branch data leak. Thêm branch scoping từ JWT."
- Blocker: "Trả entity có passwordHash ra JSON. Map sang DTO."
- Major: "Không phân trang → 300k dòng OOM. Thêm Pageable."
- Major: "N+1 address per row. JOIN FETCH."
- Khen cấu trúc controller/service và đề nghị pair 20 phút về Spring Security + pagination.

> Senior tip: Khi review API search/list, mình kiểm tra 5 điểm: input sort có whitelist không (injection + performance), phân trang bounded không, DTO không leak field nhạy cảm, authorization theo scope (branch/tenant) không chỉ role, và số query (N+1). 90% sự cố bảo mật/hiệu năng của API list đều nằm trong 5 điểm này.`,
    rubric: [
      'Chỉ ra nối chuỗi sort vào JPQL (JPQL injection, lỗi kiểu SQL injection)',
      'Chỉ ra @PreAuthorize chỉ role, thiếu branch scoping → cross-branch leak',
      'Chỉ ra trả entity có passwordHash ra JSON',
      'Chỉ ra không phân trang → OOM/latency với 300k dòng',
      'Chỉ ra N+1 query address',
      'Đề xuất bản sửa: whitelist sort, Pageable, DTO, branch scoping, JOIN FETCH',
      'Đề xuất test: security/injection/pagination/N+1/PII/validation',
    ],
    tags: ['code-review', 'spring-security', 'sql-injection', 'pagination', 'dto', 'n-plus-one', 'branch-scoping', 'pull-request'],
  },
  {
    id: 'lab-review-032',
    category: 'review',
    title: 'PR "Cache phí vận chuyển trong-process bằng ConcurrentHashMap.computeIfAbsent"',
    level: 'senior',
    scenario: `Bạn là Senior trong team Order của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7, 4 pod sau load balancer, múi giờ Asia/Ho_Chi_Minh). Chưa từng có cache trong-process; team đang dùng Redis cho trang sản phẩm. Một dev mid mở PR thêm cache phí vận chuyển theo mã bưu chính + hạng khách hàng + bucket trọng lượng + mức dịch vụ, với ý định giảm call sang Pricing Service (chỉ hỗ trợ 150 request/giây). Sự cố phát hiện sau merge: p99 của API tính phí tăng từ khoảng 180ms lên khoảng 9s trong 20 phút, có request ném IllegalStateException "Recursive update of entry with computed value", nhiều thread http-nio-8080-exec-* bị kẹt trong Pricing Service (mỗi call 200-400ms), một số khách thấy phí khác với giá app, và RAM mỗi pod tăng khoảng 600MB trong 2 giờ (cache có khoảng 500.000 khóa và không giới hạn). Hệ thống có 4 pod, cao điểm 12.000 đơn/giây; Pricing Service đang ổn định nhưng chậm. Tech lead nhờ bạn review PR này trước khi deploy sang staging và production.`,
    artifacts: [
      { name: 'PR-9101.md', lang: 'text', content: `PR #9101  feat(order): in-process cache cho phí vận chuyển
Author: minh.tran   Reviewers: you, lead.hoang   Base: develop

## What
- ShippingFeeService.feeFor(postalCode, tier, weightBucket, serviceLevel) dùng ConcurrentHashMap.computeIfAbsent(key, ...) để gọi Pricing Service một lần cho mỗi khóa.
- Mỗi pod giữ cache riêng, không chia sẻ giữa pod.
- Key gồm 4 thành phần; không có TTL, không giới hạn kích thước.
- Có 2 lần gọi computeIfAbsent lồng nhau: feeForTierOnly gọi feeFor trong mapping function.

## Why
Giảm số request lên Pricing Service từ khoảng 12.000/giây xuống khoảng 2.000/giây.

## Notes
- Spring Boot 3.3, Java 21, 4 pod
- CI xanh: unit test 1 luồng, 1 key, mock Pricing trả 3 option
- P99 mục tiêu: dưới 300ms` },
      { name: 'ShippingFeeService.java', lang: 'java', content: `@Service
public class ShippingFeeService {

    private final PricingClient pricingClient;
    private final ConcurrentHashMap<String, List<ShippingOption>> feeCache = new ConcurrentHashMap<>(); // line 6

    public List<ShippingOption> feeFor(String postalCode, String tier, String weightBucket, String serviceLevel) { // line 9
        String key = postalCode + '|' + tier + '|' + weightBucket + '|' + serviceLevel; // line 10
        List<ShippingOption> options = feeCache.computeIfAbsent(key, k -> { // line 11
            List<ShippingOption> loaded = pricingClient.calculate(postalCode, tier, weightBucket, serviceLevel); // line 12 - HTTP 200-400ms
            loaded.sort(Comparator.comparing(ShippingOption::cost)); // line 13
            return loaded; // line 14 - list trả về do Pricing Client tạo, không immutable
        }); // line 15
        options.add(new ShippingOption("COD_FEE", new BigDecimal("20000"))); // line 16 - sửa list đang nằm trong cache
        return options;
    }

    public List<ShippingOption> feeForTierOnly(String tier) { // line 20
        String key = "ALL|" + tier + "|ALL|ALL"; // line 21
        return feeCache.computeIfAbsent(key, k -> feeFor("00000", tier, "ALL", "ALL")); // line 22 - gọi lại trong mapping
    }
}` },
      { name: 'jstack-1.txt', lang: 'text', content: `JNI global refs: 42, weak refs: 3

"http-nio-8080-exec-17" #42 prio=5 os_prio=0 cpu=1204.31ms elapsed=90.12s tid=0x00007f2a1c80a000 nid=0x1f3 waiting on condition [0x00007f2a3c000000]
   java.lang.Thread.State: RUNNABLE
	at sun.net.www.protocol.http.HttpURLConnection$HttpInputStream.read(HttpURLConnection.java:1)
	at com.acme.pricing.PricingClient.calculate(PricingClient.java:88)
	at java.util.concurrent.ConcurrentHashMap.computeIfAbsent(ConcurrentHashMap.java:1)
	at com.acme.order.ShippingFeeService.lambda$feeFor$0(ShippingFeeService.java:12)
	at java.util.concurrent.ConcurrentHashMap.computeIfAbsent(ConcurrentHashMap.java:1)
	at com.acme.order.ShippingFeeService.feeFor(ShippingFeeService.java:11)
	...

"http-nio-8080-exec-23" #57 prio=5 os_prio=0 cpu=980.02ms elapsed=90.44s tid=0x00007f2a1d12b000 nid=0x2a7 waiting on condition [0x00007f2a3d000000]
   java.lang.Thread.State: TIMED_WAITING (parking)
	at jdk.internal.misc.Unsafe.park(Native Method)
	at java.util.concurrent.locks.LockSupport.park(LockSupport.java:1)
	at java.util.concurrent.ConcurrentHashMap.computeIfAbsent(ConcurrentHashMap.java:1)
	at com.acme.order.ShippingFeeService.feeFor(ShippingFeeService.java:11)
	at com.acme.order.OrderController.fee(OrderController.java:64)
	...

"http-nio-8080-exec-31" #63 prio=5 os_prio=0 cpu=880.10ms elapsed=90.77s tid=0x00007f2a1d99c000 nid=0x341 runnable
   java.lang.Thread.State: RUNNABLE
	at com.acme.order.ShippingFeeService.feeForTierOnly(ShippingFeeService.java:22)
	at java.util.concurrent.ConcurrentHashMap.computeIfAbsent(ConcurrentHashMap.java:1)
	at com.acme.order.ShippingFeeService.lambda$feeForTierOnly$0(ShippingFeeService.java:22)
	at java.util.concurrent.ConcurrentHashMap.computeIfAbsent(ConcurrentHashMap.java:1)
	at com.acme.order.ShippingFeeService.feeFor(ShippingFeeService.java:11)
	...
` },
      { name: 'app-log.txt', lang: 'text', content: `2027-02-03T10:12:07.412+07:00 INFO  c.a.o.ShippingFeeService - cache key 700000|GOLD|2-5|STANDARD loaded latency=412ms size=502311
2027-02-03T10:12:07.831+07:00 ERROR c.a.o.ShippingFeeService - IllegalStateException: Recursive update of entry with computed value key=ALL|GOLD|ALL|ALL
2027-02-03T10:12:08.001+07:00 INFO  c.a.o.OrderController - GET /api/orders/918273/fee latency=9021ms
2027-02-03T10:12:08.010+07:00 WARN  c.a.o.ShippingFeeService - cache size=502311 target<=5000
2027-02-03T10:12:08.104+07:00 INFO  c.a.o.OrderController - GET /api/orders/918274/fee latency=8870ms
2027-02-03T10:12:08.230+07:00 ERROR c.a.o.ShippingFeeService - IllegalStateException: Recursive update of entry with computed value key=ALL|SILVER|ALL|ALL` },
    ],
    questions: [
      'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor), kèm dòng code và hậu quả trên production.',
      'Giải thích tại sao mapping function của computeIfAbsent không được gọi HTTP và tại sao gọi computeIfAbsent lồng trong mapping nguy hiểm; đề xuất bản sửa cho đúng (giá trị bất biến, load ngoài compute, TTL, giới hạn kích thước, negative cache, fallback khi Pricing lỗi).',
      'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
    ],
    hints: [
      'Đọc theo thứ tự rủi ro: computeIfAbsent giữ khóa bin trong lúc mapping chạy; HTTP 200-400ms làm các thread cùng bin chờ, p99 nhảy; mapping gọi computeIfAbsent lại trên cùng map là vi phạm ràng buộc, gây IllegalStateException "Recursive update" (một số tương tác có thể deadlock); list mutable được cache rồi add() mỗi lần gọi, nên mọi request dùng chung list bị sửa; không TTL/giới hạn → 500k khóa và RAM phình; lỗi Pricing không được lưu cache nên mỗi request retry call.',
      'ConcurrentHashMap.computeIfAbsent chỉ an toàn khi mapping function ngắn, đơn giản, không I/O chậm và không cập nhật map này. Giá trị cache phải bất biến (List.copyOf/record) và mọi biến thể phí phải được tính trước khi cache. Nên dùng Caffeine LoadingCache/AsyncLoadingCache hoặc CompletableFuture single-flight với load trên executor riêng; cache key đủ 4 thành phần, có TTL và maximumSize; negative cache ngắn cho khóa chưa có; khi Pricing lỗi thì fallback last-known snapshot hoặc 503 + Retry-After, không đè lỗi lên cache.',
      'Về test: nhiều thread cùng key với WireMock chậm 500ms phải chỉ 1 lần gọi Pricing và không exception; test giá trị bất biến (sửa list trả về thì cache không đổi); test TTL và size cap; test negative cache; test Pricing treo/ lỗi với timeout và circuit breaker; test 4 pod và invalidation khi quy tắc đổi. Khen phần ý định giảm tải, nhưng yêu cầu refactor trước merge.',
    ],
    answer: `**Tóm tắt:** PR có 3 blocker: mapping function của computeIfAbsent gọi HTTP blocking (200-400ms) trong khi giữ khóa bin, nên nhiều thread chờ và p99 ~9s; gọi computeIfAbsent lồng trong mapping (feeForTierOnly) vi phạm ràng buộc "không cập nhật map này" nên ném IllegalStateException "Recursive update of entry with computed value" (một số tương tác có thể deadlock); giá trị cache là list mutable do Pricing Client trả về và code add() vào nó mỗi lần gọi, nên mọi request dùng chung một list bị sửa, phí nhảy và dữ liệu bẩn. Major: không TTL/giới hạn kích thước → khoảng 500.000 khóa và RAM +600MB/pod; không cache negative và không xử lý lỗi Pricing; không có invalidation khi quy tắc đổi. Minor: metrics hit/miss và log quá nhiều. Không approve; đề xuất không I/O trong computeIfAbsent, giá trị bất biến, Caffeine/async loading single-flight, TTL + cap, negative cache ngắn, fallback/circuit breaker.

### Nguyên nhân gốc

ConcurrentHashMap.computeIfAbsent thực hiện một lượt nguyên tử: nó khoá bin (bucket) tương ứng rồi gọi mapping function trong suốt thời gian đó. Các thread khác cùng bin phải chờ; thread khác bin có thể đi tiếp, nhưng nếu load rất cao thì đa số request đều rơi vào vài bin nóng. Mapping function chậm 200-400ms nghĩa là khóa bin bị giữ 200-400ms mỗi lần miss; với 12.000 đơn/giây và cache miss do key mới/lần đầu, p99 tăng vọt và thread pool Tomcat cạn.

Ngoài ra, docs của ConcurrentHashMap nói rõ mapping function phải ngắn, đơn giản và không được cập nhật các mappings khác của map này. Nếu mapping gọi computeIfAbsent lại trên cùng map (feeForTierOnly gọi feeFor), nó là cập nhật đệ quy; JDK ném IllegalStateException "Recursive update of entry with computed value". Với nhiều bin khác nhau, thứ tự khoá có thể tạo deadlock, nên coi đây là không an toàn tuyệt đối.

Cuối cùng, giá trị được cache là List<ShippingOption> trả từ Pricing Client, không immutable. Dòng 16 add() vào list đó thay đổi chính object đang nằm trong cache cho mọi thread và mọi lần gọi sau. Mỗi lần feeFor có thể thêm một phần tử COD_FEE, nên list phình và dữ liệu lệch; nếu list có cấu trúc phân cấp, caller sửa cũng làm bẩn cache dùng chung.

### Dẫn chứng

- PR-9101.md: "dùng ConcurrentHashMap.computeIfAbsent(key, ...) để gọi Pricing Service một lần cho mỗi khóa", "không có TTL, không giới hạn kích thước", "feeForTierOnly gọi feeFor trong mapping function".
- ShippingFeeService.java:11-15: mapping function gọi pricingClient.calculate (đường HTTP 200-400ms) rồi return list; dòng 16 options.add(...) sửa list đang cache; dòng 22 gọi feeFor bên trong computeIfAbsent.
- jstack-1.txt: exec-17 và exec-23 đang trong PricingClient.calculate/computeIfAbsent; exec-31 có stack feeForTierOnly → feeFor → computeIfAbsent (đệ quy). Ba thread cùng lúc giữ chờ cho thấy ảnh hưởng đa thread, không chỉ một request.
- app-log.txt: 10:12:07.412 load 412ms cho key 700000|GOLD|2-5|STANDARD; 10:12:07.831 ném IllegalStateException cho key=ALL|GOLD|ALL|ALL; 10:12:08.001 request 918273 mất 9021ms; 10:12:08.010 request 918274 mất 8870ms; cache size=502311 với target<=5000. Các con số này khớp với mô tả p99 ~9s và RAM +600MB/pod.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | ShippingFeeService 11-15 | Mapping function gọi HTTP blocking trong khi giữ khóa bin của ConcurrentHashMap | Thread chờ, thread pool cạn, p99 ~9s; request người dùng treo |
| Blocker | ShippingFeeService 22 | computeIfAbsent lồng trong mapping trên cùng map | IllegalStateException "Recursive update of entry with computed value"; một tương tác có thể deadlock |
| Blocker | ShippingFeeService 14-16 | Cache list mutable rồi options.add() mỗi lần gọi | Mọi request dùng chung list bị sửa, phí và số item lệch; dữ liệu bẩn lan sang các request khác |
| Major | PR-9101 Notes + ShippingFeeService 6 | Không TTL, không maximumSize | Khoảng 500.000 khóa, RAM +600MB/pod trong 2 giờ; cache phình vô hạn |
| Major | ShippingFeeService 11-15 | Lỗi Pricing không được cache negative; mỗi request retry HTTP | Khi Pricing chậm/lỗi, thundering herd về Pricing; không có tắt dòng |
| Major | PR-9101 | Không invalidation khi quy tắc phí đổi | Khách thấy phí cũ sau khi Pricing cập nhật; cần version/TTL |
| Minor | ShippingFeeService 12, app-log | Log key đầy đủ và kích thước cache; không metric hit/miss | Khó khai thác sự cố; log có thể phình và lộ dữ liệu vận chuyển |

### Cách sửa đề xuất

Tách I/O ra khỏi khoá cache: dùng Caffeine LoadingCache (hoặc CompletableFuture single-flight) để mỗi khóa chỉ load một lần, các thread khác chờ cùng kết quả; giá trị cache là danh sách bất biến (List.copyOf) và đã bao gồm mọi thành phần phí (gộp COD_FEE vào snapshot trước khi cache). Ví dụ dạng Caffeine:

~~~java
private final LoadingCache<String, List<ShippingOption>> cache = Caffeine.newBuilder()
    .maximumSize(50_000)
    .expireAfterWrite(Duration.ofMinutes(10))
    .build(key -> {
        List<ShippingOption> loaded = pricingClient.calculate(/* 4 tham số */);
        List<ShippingOption> snapshot = new ArrayList<>(loaded);
        snapshot.add(new ShippingOption("COD_FEE", new BigDecimal("20000")));
        return List.copyOf(snapshot); // bất biến, không add lại sau khi cache
    });
~~~

Nếu muốn giữ ConcurrentHashMap: dùng computeIfAbsent chỉ để tạo CompletableFuture, I/O chạy trên executor riêng, xóa future khi lỗi; caller chờ kết quả hoặc trả về CompletableFuture theo ngữ cảnh. Tuyệt đối không gọi computeIfAbsent/compute/merge lại trên cùng map trong mapping.

Thêm TTL theo nhu cầu (ví dụ 5-10 phút) và maximumSize (ví dụ 50.000); key nên có version/ngày của quy tắc để đổi phí không phải xoá toàn bộ. Negative cache: khóa chưa có kết quả thì lưu một danh sách rỗng với TTL rất ngắn (ví dụ 30 giây) để tránh gọi lặp lại; không cache lỗi thời gian. Khi Pricing lỗi hoặc treo: circuit breaker + timeout ngắn, fallback last-known snapshot theo tier/region nếu có, nếu không thì trả 503 có Retry-After; đừng để request chờ vô hạn. Nếu cần nhất quán giữa các pod, dùng Redis hoặc broadcast version thay vì tin mỗi pod có cùng cache.

### Phòng ngừa

- Checklist review: không I/O chậm trong computeIfAbsent/compute/merge; mapping phải ngắn và không cập nhật map đó; giá trị cache bất biến; có TTL và giới hạn kích thước; có negative cache; có fallback và metric.
- Ưu tiên công cụ có single-flight và xử lý lỗi sẵn (Caffeine) thay vì tự viết kết hợp map + HTTP.
- Đo hit/miss, latency load, memory, lỗi Pricing; load test 4 pod với key mới và key nóng.
- Khi quy tắc phí đổi, dùng version trong key hoặc event broadcast; không chờ TTL chậm nếu cần tức thì.

### Test cần thêm trước khi approve

- Test concurrency: 100 thread cùng key, WireMock delay 500ms; assert Pricing gọi 1 lần, không exception, thời gian trong ngưỡng.
- Test không đệ quy: gọi feeForTierOnly nhiều thread đồng thời, assert không IllegalStateException và chỉ 1 load cho key phụ.
- Test bất biến: lấy list từ cache, add/sửa item, gọi lại và assert dữ liệu gốc không đổi; assert COD_FEE nằm trong snapshot và không nhân đôi.
- Test TTL/size: TTL ngắn hết hạn thì load lại; maximumSize bị chặn thì evict theo chính sách của Caffeine.
- Test negative cache: mã bưu chính lạ lần 1 gọi Pricing, lần 2 không gọi (trong TTL ngắn).
- Test Pricing lỗi/treo: timeout cắt, circuit breaker mở, fallback last-known hoặc 503; assert không thundering herd.
- Test 4 pod: mỗi pod cache riêng, quy tắc đổi có version/invalidate đúng.

### Cách viết comment review

- Blocker: "Mapping function gọi HTTP 200-400ms trong khi giữ khóa bin của ConcurrentHashMap, nên thread chờ và p99 ~9s. Đưa load ra khỏi computeIfAbsent (Caffeine/CompletableFuture single-flight)."
- Blocker: "feeForTierOnly gọi computeIfAbsent lồng trên cùng map, gây IllegalStateException Recursive update (có thể deadlock). Bỏ lần gọi lồng, xử lý tier riêng hoặc load gộp."
- Blocker: "Cache list mutable rồi add() mỗi lần gọi, mọi request dùng chung list bị sửa. Trả List.copyOf/record bất biến và tính COD_FEE trước khi cache."
- Major: "Không TTL/maximumSize → 500k khóa và RAM +600MB/pod. Thêm expireAfterWrite và maximumSize; có version key khi quy tắc đổi."
- Major: "Lỗi Pricing không cache negative và không fallback, gây thundering herd. Thêm negative cache ngắn, timeout, circuit breaker, fallback/503."
- Khen phần ý định giảm tải và key đủ 4 thành phần; đề nghị pair về cơ chế cache của Caffeine trước khi sửa tiếp.

> Senior tip: Khi review bất kỳ cache nào dùng map nguyên tử, mình hỏi ba câu: mapping function có I/O chậm không, có cập nhật lại map đó không, giá trị có immutable không. Ba câu này bắt được phần lớn sự cố treo, lỗi Recursive update và dữ liệu bẩn trong cache. Thêm hai thói quen: luôn có TTL/giới hạn kích thước, và luôn có đường fallback khi nguồn dữ liệu lỗi. Cache mà không biết hit rate và độ phình của nó thì chỉ là rủi ro chờ xảy ra.`,
    rubric: [
      'Chỉ ra mapping function gọi HTTP blocking trong khi giữ khóa bin → thread chờ, p99 ~9s',
      'Chỉ ra computeIfAbsent lồng trên cùng map → IllegalStateException Recursive update/deadlock',
      'Chỉ ra cache list mutable rồi add() → mọi request dùng chung list bị sửa',
      'Chỉ ra không TTL/maximumSize → 500k khóa, RAM +600MB/pod',
      'Chỉ ra lỗi Pricing không cache negative/fallback → thundering herd',
      'Đề xuất bản sửa: load ngoài compute, giá trị bất biến, TTL/cap, negative cache, fallback/circuit breaker',
      'Đề xuất test: concurrency, bất biến, TTL/size, negative, Pricing lỗi, 4 pod',
    ],
    tags: ['code-review', 'cache', 'concurrenthashmap', 'computeifabsent', 'deadlock', 'immutability', 'caffeine', 'ttl', 'negative-cache', 'circuit-breaker', 'pull-request'],
  },
  {
    id: 'lab-review-033',
    category: 'review',
    title: 'PR "Job gửi xác nhận đơn hàng cho khách"',
    level: 'senior',
    scenario: `Bạn là Senior trong team Order của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, SMTP provider, 3 pod sau load balancer, múi giờ Asia/Ho_Chi_Minh). Hệ thống có khoảng 18.000 đơn mới/ngày; job gửi email "đơn hàng đã được xác nhận" cho đơn PAID, yêu cầu tối đa một email cho mỗi đơn. Một dev mid mở PR thêm job chạy mỗi 10 phút bằng @Scheduled(fixedRate = 600000), không có ShedLock, quét theo LIMIT/OFFSET 500 và gửi email có retry 2 lần. Sau 2 ngày: khách với đơn 88412 nhận 3 email giống hệt; đơn 91077 (tạo lúc 10:14) không nhận email đến 10:41; job chạy khoảng 31 phút nên lượt kế tiếp chồng lên lượt cũ; mail provider backlog khoảng 40.000; bảng notification có khoảng 1,2 triệu dòng, trong đó 8.000 dòng trùng theo (order_id, type). Tech lead nhờ bạn review trước khi deploy production ngày mai.`,
    artifacts: [
      { name: 'PR-9301.md', lang: 'text', content: `PR #9301  feat(order): job gửi email xác nhận đơn hàng
Author: quan.phan   Reviewers: you, lead.minh   Base: develop

## What
- @Scheduled(fixedRate = 600000) gọi OrderNotificationJob.run()
- Truy vấn Order not notified theo LIMIT/OFFSET 500
- Gửi email qua MailClient, retry 2 lần khi lỗi
- Lưu Notification(order_id, ORDER_CONFIRMED) SAU khi gửi
- Đã thêm unique constraint notification(order_id, type)

## Why
Gửi email xác nhận đơn hàng tự động cho khách, tránh phải làm tay.

## Notes
- Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod
- CI xanh: unit test 1 pod, 1 đơn, mail giả lập
- ~18.000 đơn/ngày; job dự kiến chạy 5-10 phút
- Chưa test 3 pod, dữ liệu chen vào giữa lượt, mail treo` },
      { name: 'OrderNotificationJob.java', lang: 'java', content: `@Component
public class OrderNotificationJob {

    private final OrderRepository orderRepository;
    private final MailClient mailClient;
    private final NotificationRepository notificationRepository;

    @Scheduled(fixedRate = 600_000) // line 9 - không ShedLock; 3 pod cùng bắn
    public void run() { // line 10
        int page = 0; // line 11
        while (true) { // line 12
            List<Order> orders = orderRepository.findNotNotified(page * 500, 500); // line 13 - LIMIT/OFFSET
            if (orders.isEmpty()) break; // line 14
            for (Order order : orders) { // line 15
                sendWithRetry(order); // line 16
            } // line 17
            page++; // line 18
        } // line 19
    } // line 20

    private void sendWithRetry(Order order) { // line 23
        for (int attempt = 1; attempt <= 2; attempt++) { // line 24
            try { // line 25
                mailClient.sendConfirmation(order); // line 26 - gửi email
                notificationRepository.save(new Notification(order.getId(), "ORDER_CONFIRMED", attempt)); // line 27 - lưu SAU khi gửi
                return; // line 28
            } catch (Exception e) { // line 29
                log.warn("Gửi thất bại order={} attempt={}", order.getId(), attempt, e); // line 30
                sleep(2_000); // line 31
            } // line 32
        } // line 33
    } // line 34
}` },
      { name: 'OrderRepository.java', lang: 'java', content: `@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("select o from Order o where o.notified = false order by o.id asc limit :limit offset :offset") // line 4
    List<Order> findNotNotified(@Param("offset") int offset, @Param("limit") int limit);
}` },
      { name: 'mail-log.txt', lang: 'text', content: `2027-02-10T10:02:11.220+07:00 INFO  mail.provider - order=88412 to=anh@example.com subject="Đơn hàng đã được xác nhận" message-id=<a1f0@mail> status=SENT
2027-02-10T10:12:14.902+07:00 INFO  mail.provider - order=88412 to=anh@example.com subject="Đơn hàng đã được xác nhận" message-id=<b2e1@mail> status=SENT
2027-02-10T10:22:29.410+07:00 WARN  mail.provider - order=88412 to=anh@example.com attempt=2 timeout after 30000ms
2027-02-10T10:22:31.771+07:00 INFO  mail.provider - order=88412 to=anh@example.com subject="Đơn hàng đã được xác nhận" message-id=<c3d2@mail> status=SENT
2027-02-10T10:14:02.000+07:00 INFO  order.created - order=91077 status=PAID
2027-02-10T10:41:55.110+07:00 INFO  mail.provider - order=91077 to=bin@example.com subject="Đơn hàng đã được xác nhận" message-id=<d4e3@mail> status=SENT` },
      { name: 'job-log.txt', lang: 'text', content: `2027-02-10T10:00:00.100+07:00 INFO  c.a.o.OrderNotificationJob - pod=order-notify-7f9c-1 start page=0 offset=0
2027-02-10T10:00:00.104+07:00 INFO  c.a.o.OrderNotificationJob - pod=order-notify-7f9c-2 start page=0 offset=0
2027-02-10T10:00:00.105+07:00 INFO  c.a.o.OrderNotificationJob - pod=order-notify-7f9c-3 start page=0 offset=0
2027-02-10T10:02:11.220+07:00 INFO  c.a.o.OrderNotificationJob - pod=7f9c-1 sent order=88412 attempt=1
2027-02-10T10:10:00.200+07:00 INFO  c.a.o.OrderNotificationJob - pod=7f9c-1 next run start page=0 offset=0 (lượt trước chạy 10 phút, chưa thấy 31 phút)
2027-02-10T10:12:14.902+07:00 INFO  c.a.o.OrderNotificationJob - pod=7f9c-2 sent order=88412 attempt=1 page=14 offset=7000
2027-02-10T10:14:02.000+07:00 INFO  order.created - order=91077 status=PAID
2027-02-10T10:20:00.300+07:00 INFO  c.a.o.OrderNotificationJob - pod=7f9c-1 still running page=24 offset=12000; pod=7f9c-2 start page=0 offset=0; pod=7f9c-3 start page=0 offset=0
2027-02-10T10:22:31.771+07:00 INFO  c.a.o.OrderNotificationJob - pod=7f9c-3 sent order=88412 attempt=2 page=18 offset=9000
2027-02-10T10:31:00.000+07:00 INFO  c.a.o.OrderNotificationJob - pod=7f9c-1 run 10:00-10:31 completed pages=37; 91077 chưa tới cuối trang
2027-02-10T10:41:55.110+07:00 INFO  c.a.o.OrderNotificationJob - pod=7f9c-1 sent order=91077 attempt=1 page=200 offset=100000
2027-02-10T10:41:56.000+07:00 INFO  c.a.o.OrderNotificationJob - notification rows=1200000 duplicates=8000` },
    ],
    questions: [
      'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor), kèm dòng code và hậu quả trên production.',
      'Giải thích tại sao @Scheduled không khoá phân tán và tại sao OFFSET kém an toàn khi dữ liệu thay đổi giữa lượt; đề xuất bản sửa (ShedLock hoặc FOR UPDATE SKIP LOCKED, keyset pagination, ghi ý định trước khi gửi, fixedDelay, trạng thái/retry).',
      'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
    ],
    hints: [
      'Đọc theo thứ tự rủi ro: 3 pod cùng @Scheduled không khoá → cùng gửi; OFFSET là vị trí cố định, dòng mới chen cuối/giữa làm cửa sổ thay đổi → bỏ sót hoặc đọc lại; retry gửi khi provider timeout là gửi lại mơ hồ, và lưu Notification SAU khi gửi nên crash giữa hai bước vẫn trùng; unique chỉ có ích khi ghi ý định TRƯỚC khi gửi và xử lý lỗi constraint; fixedRate chồng lượt nếu job chạy > 10 phút; thiếu cảnh báo backlog/job lâu.',
      'Dùng ShedLock (lockAtMostFor lớn hơn thời gian chạy tối đa, ví dụ PT45M) hoặc claim hàng bằng SELECT ... FOR UPDATE SKIP LOCKED; keyset pagination theo id (WHERE id > lastId ORDER BY id LIMIT 500) và lưu checkpoint xuống DB sau mỗi batch; ghi Notification PENDING/IDEMPOTENT với unique (order_id, type) trước khi gửi, commit, gửi ngoài transaction, rồi cập nhật SENT/FAILED; fixedDelay thay fixedRate; mỗi batch một transaction, tách SMTP khỏi transaction; retry có backoff/jitter và số lần tối đa, xử lý ambiguous timeout bằng kiểm tra intent/provider trước khi gửi lại.',
      'Test: 2 pod đồng thời chỉ gửi 1 lần; mail provider chậm/timeout, kill pod giữa chừng; chèn đơn mới giữa lúc quét; restart; unique constraint bị vi phạm; job chạy lâu hơn chu kỳ; assert không trùng/không bỏ sót và cảnh báo kích hoạt. Khen phần có unique constraint, nhưng yêu cầu refactor trước merge.',
    ],
    answer: `**Tóm tắt:** PR có 3 blocker: không khoá phân tán nên 3 pod cùng @Scheduled gửi trùng; OFFSET là vị trí cố định nên khi có đơn mới chen vào (đầu/cuối) cửa sổ kết quả thay đổi → bỏ sót hoặc đọc lại; retry sau timeout mơ hồ và lưu Notification SAU khi gửi nên trùng hoặc mất dấu, unique constraint không được dùng trước khi gửi. Major: fixedRate chồng lượt khi job ~31 phút, không checkpoint/state, không cảnh báo backlog/job lâu, không xử lý ambiguous timeout. Minor: log có email/đơn và thiếu metric. Không approve; đề xuất ShedLock hoặc FOR UPDATE SKIP LOCKED, keyset pagination theo id, ghi ý định unique trước khi gửi, fixedDelay, trạng thái/retry, outbox/provider idempotency.

### Nguyên nhân gốc

Spring @Scheduled là scheduler trong từng ứng dụng: mỗi pod đều có scheduler riêng và đều bắn đúng mốc. Không có ShedLock/leader election thì cả 3 pod chạy cùng một job, mỗi pod quét từ offset 0, nên cùng một đơn bị xử lý nhiều lần. Đây là lỗi phân tán cơ bản: thứ tự chạy trên nhiều node không do @Scheduled sắp xếp.

LIMIT/OFFSET phân trang theo vị trí trong kết quả, không theo khóa ổn định. Khi dữ liệu thay đổi giữa các trang (đơn mới có id lớn hơn nếu ORDER BY desc, hoặc chen giữa), vị trí 500 ứng với một dòng khác, nên có thể bỏ sót dòng mới hoặc đọc lại dòng cũ. Với ORDER BY id asc, đơn mới nằm cuối; lượt đang chạy có thể không tới chân trong thời gian chạy 31 phút, nên đơn 91077 chờ đến 10:41. Nếu dùng desc hoặc backfill, dòng mới đẩy cửa sổ và làm dòng cũ bị đọc lại. OFFSET không phải cơ chế "đã xử lý tới đâu"; cần keyset theo id hoặc checkpoint bền vững.

Về email: SMTP/provider là side effect ngoài PostgreSQL, không rollback được. Gửi rồi lưu Notification có cửa sổ crash: email đã đi nhưng lưu lỗi → lần sau gửi lại; gửi thất bại nhưng provider thực tế đã nhận (timeout mơ hồ) → retry lại trùng. Unique (order_id, type) chỉ chống trùng nếu ghi bản ghi ý định TRƯỚC khi gửi và xử lý lỗi constraint đúng cách; lưu sau khi gửi thì không.

### Dẫn chứng

- PR-9301.md: "@Scheduled(fixedRate = 600000)" không có ShedLock; "Lưu Notification(...) SAU khi gửi"; "Đã thêm unique constraint notification(order_id, type)" nhưng không nói dùng nó khi nào.
- OrderNotificationJob.java:9-19: fixedRate, vòng lặp OFFSET, không khoá; dòng 26-27 gửi rồi mới save; dòng 29-33 retry 2 lần mà không kiểm tra intent/provider.
- OrderRepository.java:4: order by o.id asc limit/offset; không keyset, không checkpoint.
- mail-log.txt: 10:02:11 88412 message-id a1f0 SENT; 10:12:14 88412 b2e1 SENT; 10:22:29 timeout attempt=2 rồi 10:22:31 c3d2 SENT; 10:14:02 91077 PAID; 10:41:55 91077 d4e3 SENT. Ba message-id khác nhau cho cùng một đơn cho thấy ba lần gửi thật.
- job-log.txt: 10:00:00 ba pod cùng start page=0 offset=0; 10:12:14 7f9c-2 gửi 88412 ở page=14 offset=7000; 10:20:00 7f9c-1 còn page=24 offset=12000 khi 7f9c-2/7f9c-3 start lại; 10:31:00 lượt 10:00-10:31 xong 37 trang nhưng 91077 chưa tới; 10:41:55 gửi 91077 ở page=200 offset=100000; cuối cùng notification rows=1.200.000 duplicates=8.000. Các con số này khớp với triệu chứng 3 email/88412, chờ 27 phút cho 91077 và 8.000 dòng trùng.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | OrderNotificationJob 9-19 | Không ShedLock/leader election, 3 pod cùng @Scheduled | Cả 3 pod quét từ offset 0, gửi trùng email cho cùng đơn |
| Blocker | OrderRepository 4, OrderNotificationJob 11-18 | OFFSET theo vị trí, không keyset/checkpoint; dữ liệu chen vào | Bỏ sót đơn mới trong lượt (91077 chờ đến 10:41); với desc/backfill có thể đọc lại dòng cũ |
| Blocker | OrderNotificationJob 26-27 | Gửi email rồi mới save Notification; crash giữa hai bước | Email đã đi nhưng không có bản ghi → lần sau gửi trùng; hoặc save lỗi rồi gửi lại |
| Blocker | OrderNotificationJob 24-33 | Retry 2 lần không kiểm tra intent/provider, timeout mơ hồ | Gửi lại khi provider đã nhận → trùng; không có backoff/jitter |
| Major | OrderNotificationJob 9, 10 | fixedRate chồng lượt khi job ~31 phút | Hai lượt chạy cùng lúc trong cùng pod, tăng tải và gửi trùng |
| Major | PR-9301 | Unique constraint không được dùng trước khi gửi, không xử lý lỗi constraint | Trùng vẫn có thể xảy ra; nếu dùng sai thì lỗi làm dừng lượt |
| Major | job-log/mail-log | Không có alert/metric cho job chạy lâu, backlog, số trùng | Nhận lúc khách đã thấy 3 email, backlog 40.000 |
| Minor | mail-log/job-log | Log email/đơn, không log intent/attempt rõ ràng | Rò rỉ dữ liệu cá nhân, khó điều tra |

### Cách sửa đề xuất

Chọn một trong hai mô hình: ShedLock cho toàn job (lockAtMostFor PT45M > 31 phút, lockAtLeastFor PT1M, provider JDBC/Redis) để chỉ một pod chạy; hoặc bảng job queue với SELECT ... FOR UPDATE SKIP LOCKED để nhiều pod claim hàng khác nhau, mỗi hàng một transaction. Với ShedLock vẫn phải đảm bảo job không chồng lượt trong cùng pod: dùng fixedDelay (chờ sau khi lượt trước xong) hoặc scheduler riêng.

Quét theo keyset: WHERE o.id > :lastId AND o.notified = false ORDER BY o.id ASC LIMIT 500, sau mỗi batch lưu lastId/ checkpoint xuống DB (hoặc cập nhật trạng thái đơn) để lượt restart không từ đầu. Không dùng OFFSET cho dữ liệu lớn thay đổi liên tục.

Gửi email có idempotency: trong cùng transaction với đơn, ghi Notification(order_id, 'ORDER_CONFIRMED', status=PENDING, attempt=0) với unique (order_id, type); nếu constraint vi phạm thì coi như đã có ý định và bỏ qua. Commit intent, rồi gửi email ngoài transaction (hoặc qua outbox worker), sau đó cập nhật SENT/FAILED với attempt/next_retry_at. Nếu provider hỗ trợ idempotency key, truyền key ổn định theo (order_id, type); nếu timeout mơ hồ, kiểm tra intent/provider trước khi gửi lại. Retry có backoff tăng dần + jitter, tối đa N lần, sau đó FAILED để alert.

Tách transaction khỏi SMTP: transaction ngắn cho ghi/cập nhật, gửi ở ngoài; hoặc outbox table trong transaction và worker gửi. fixedDelay, batch size vừa phải, timeout mail rõ ràng, metric job duration/backlog/duplicates/retry, alert khi vượt ngưỡng. Nếu cần nhiều pod và không muốn ShedLock, dùng SKIP LOCKED claim để mỗi đơn chỉ một pod xử lý.

### Phòng ngừa

- Mọi tác dụng phụ ra ngoài DB (email, SMS, API) phải có idempotency key/unique intent; coi luồng là at-least-once và thiết kế để trùng an toàn.
- Job định kỳ nhiều pod: khoá phân tán hoặc claim hàng; luôn có timeout và cảnh báo duration/backlog.
- Test với dữ liệu chen vào giữa lượt, kill pod, provider timeout, restart; theo dõi duplicate/miss.
- Không dùng OFFSET cho bảng lớn/dịch chuyển; keyset + checkpoint.

### Test cần thêm trước khi approve

- Test 2 pod đồng thời: mail giả lập chậm, assert mỗi đơn chỉ 1 email và 1 notification intent.
- Test crash giữa send và save: giả lập provider SENT nhưng save lỗi, chạy lại, assert không gửi thứ hai nhờ intent/unique.
- Test timeout mơ hồ: provider timeout nhưng thực tế đã nhận, assert không gửi trùng (kiểm tra intent/provider).
- Test chèn đơn mới giữa lúc quét (id mới, cả desc/asc), assert keyset không bỏ sót/đọc lại; so sánh đếm expected vs sent.
- Test job chạy > chu kỳ: fixedDelay/overlap, assert không 2 lượt cùng lúc; ShedLock test 3 pod.
- Test unique constraint vi phạm: xử lý như đã xử lý, không ném ra làm dừng lượt.
- Test alert/metric: job 31 phút và backlog 40.000 kích cảnh báo.

### Cách viết comment review

- Blocker: "Không ShedLock, 3 pod cùng fixedRate → cùng gửi. Thêm ShedLock lockAtMostFor PT45M hoặc claim FOR UPDATE SKIP LOCKED."
- Blocker: "OFFSET theo vị trí, không keyset/checkpoint; đơn 91077 mới chen cuối nên lượt 31 phút không tới. Dùng WHERE id > lastId ORDER BY id LIMIT 500 và checkpoint DB."
- Blocker: "Gửi rồi save Notification; crash giữa hai bước trùng. Ghi intent PENDING unique trước khi gửi, commit, gửi ngoài transaction, cập nhật SENT/FAILED."
- Major: "fixedRate chồng lượt khi job 31 phút; dùng fixedDelay hoặc scheduler riêng, cảnh báo duration/backlog."
- Major: "Retry không kiểm tra intent/provider; timeout mơ hồ vẫn gửi trùng. Thêm idempotency key, backoff/jitter, tối đa N lần, FAILED + alert."
- Khen đã có unique constraint và tách job riêng; đề nghị pair về idempotency/outbox trước khi merge.

> Senior tip: Với job tác dụng phụ ra ngoài hệ thống, mình luôn hỏi ba câu: chỉ một pod chạy không, quet theo khóa ổn định hay vị trí, và có bản ghi ý định unique trước khi gửi không. Ba câu này bắt được phần lớn sự cố trùng email, bỏ sót đơn và restart mất checkpoint. Thêm hai thói quen: dùng fixedDelay thay fixedRate cho job có thể chạy dài, và luôn có metric/backlog + alert để biết job đang chậm chứ không phải khách gửi email trùng.`,
    rubric: [
      'Chỉ ra không ShedLock/3 pod cùng @Scheduled → gửi trùng',
      'Chỉ ra OFFSET không keyset/checkpoint → bỏ sót/đọc lại khi dữ liệu chen',
      'Chỉ ra gửi email rồi save Notification, crash giữa hai bước → trùng/mất dấu',
      'Chỉ ra retry không idempotency, timeout mơ hồ → gửi trùng',
      'Chỉ ra fixedRate chồng lượt khi job 31 phút',
      'Đề xuất ShedLock/SKIP LOCKED, keyset + checkpoint, intent unique trước khi gửi, fixedDelay, trạng thái/retry',
      'Đề xuất test: 2 pod, crash, timeout mơ hồ, chèn đơn, overlap, unique/alert',
    ],
    tags: ['code-review', 'scheduled', 'shedlock', 'offset-pagination', 'keyset', 'idempotency', 'outbox', 'email', 'retry', 'duplicate', 'pull-request'],
  },

  {
    id: 'lab-review-034',
    category: 'review',
    title: 'PR "Payout ra ngân hàng qua TechPay": retry không idempotent và retry cả lỗi 422',
    level: 'senior',
    scenario: `Bạn là Senior trong team **Payments** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 6 pod sau load balancer). Một dev mid mở PR để gửi tiền cho khách (payout) qua API đối tác TechPay: batch payout ngày 18/03/2027 có ~12.400 giao dịch, cao điểm ~300 payout/phút; mỗi payout có payoutId (PO-xxxx), số tài khoản ngân hàng khách, số tiền và mã ngân hàng. PR thêm @Retryable 3 lần cho lệnh POST /v1/transfers, retry cả Exception (kể cả 422), không có Idempotency-Key, timeout connect/read 2000ms (p99 TechPay ~8s) và log body gồm số tài khoản, số tiền. CI xanh (unit test mock partner, timeout và 500 retry pass). Trước khi merge, team chạy rehearsal trên staging với 12.400 payout giả và tái hiện: một payout bị trừ tiền 2 lần ở TechPay, một payout lỗi 422 bị retry 3 lần vô ích, batch trễ. Tech lead nhờ bạn review và đề xuất cách sửa trước khi chạy lại batch.`,
    artifacts: [
      { name: 'PR-9101.md', lang: 'text', content: `PR #9101  feat(payout): payout to customer bank account via partner TechPay
Author: minh.doan   Reviewers: you, lead.pham   Base: release/2027.03

## What
- Batch payout ngày 18/03/2027: 12.400 payout, mỗi payout có payoutId (PO-xxxx), accountNumber, amount, bankCode
- PayoutService.payout(...) -> PartnerPayoutClient.payout(...) -> POST /v1/transfers
- PartnerPayoutClient: @Retryable(maxAttempts=3, backoff=@Backoff(delay=1000), retryFor=Exception.class)
- Không gửi Idempotency-Key
- SimpleClientHttpRequestFactory: connect 2000ms, read 2000ms
- Log request body (accountNumber, amount, bankCode) và response
- Catch PartnerException, log error, rethrow

## Why
TechPay đôi khi chậm (p99 ~8s) hoặc trả 5xx; retry để tăng thành công. Batch chạy 12.400 payout, cao điểm ~300/phút.

## Notes
- Spring Boot 3.3, Java 21, PostgreSQL 15, API TechPay
- CI xanh: unit test mock partner, timeout + 500 retry pass
- 422 "beneficiary account locked" vẫn retry vì dev nghĩ partner tự mở khóa sau ~1s
- Không có unique constraint/state trên payout theo request id
- Staging rehearsal 18/03 10:12 tái hiện duplicate và 422 retry` },
      { name: 'PayoutClient.java', lang: 'java', content: `@Service
public class PartnerPayoutClient {

    private final RestClient restClient;

    public PartnerPayoutClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2000); // line 8 - quá ngắn so p99 ~8s
        factory.setReadTimeout(2000);    // line 9 - quá ngắn
        this.restClient = RestClient.builder()
                .baseUrl("https://api.techpay.vn/v1")
                .defaultHeader("Content-Type", "application/json")
                .requestFactory(factory)
                .build();
    }

    @Retryable(maxAttempts = 3, backoff = @Backoff(delay = 1000), retryFor = Exception.class) // line 17
    public PayoutResponse payout(PayoutRequest req) { // line 18
        log.info("PAYOUT request: {}", req); // line 19 - body gồm accountNumber, amount
        PayoutResponse resp = restClient.post() // line 20
                .uri("/transfers")
                .body(req)
                .retrieve()
                .body(PayoutResponse.class); // line 24
        log.info("PAYOUT response: {}", resp); // line 25
        return resp;
    }
}

public record PayoutRequest(String payoutId, String accountNumber, long amount, String bankCode) {}
public record PayoutResponse(String payoutId, String transferId, String status) {}` },
      { name: 'bank-payouts.log', lang: 'text', content: `2027-03-18T10:12:04.400+07:00 INFO  techpay.transfer - transferId=PAY-7781 payoutId=PO-55120 account=0123456789 amount=24500000 bank=TECHBANK status=CREATED
2027-03-18T10:12:06.500+07:00 INFO  techpay.transfer - transferId=PAY-7782 payoutId=PO-55120 account=0123456789 amount=24500000 bank=TECHBANK status=CREATED
2027-03-18T10:12:09.100+07:00 WARN  techpay.transfer - payoutId=PO-55121 account=99887766 amount=3200000 bank=SACOMBANK status=REJECTED code=422 reason=beneficiary account locked
2027-03-18T10:12:10.100+07:00 WARN  techpay.transfer - payoutId=PO-55121 account=99887766 amount=3200000 bank=SACOMBANK status=REJECTED code=422 reason=beneficiary account locked
2027-03-18T10:12:11.100+07:00 WARN  techpay.transfer - payoutId=PO-55121 account=99887766 amount=3200000 bank=SACOMBANK status=REJECTED code=422 reason=beneficiary account locked
2027-03-18T10:12:20.000+07:00 INFO  techpay.batch - batch=PO-BATCH-0918 accepted=12400 duplicateSuspect=86 permanentReject=42

# Sao kê TechBank kỳ 2027-03-18 (extract):
# PAY-7781 | 2027-03-18 10:12:04 | 24,500,000 | 0123456789 | success
# PAY-7782 | 2027-03-18 10:12:06 | 24,500,000 | 0123456789 | success` },
      { name: 'app-payout.log', lang: 'text', content: `2027-03-18T10:12:03.110+07:00 INFO  c.e.p.PartnerPayoutClient - PAYOUT request: payoutId=PO-55120 accountNumber=0123456789 amount=24500000 bankCode=TECHBANK
2027-03-18T10:12:05.110+07:00 ERROR c.e.p.PartnerPayoutClient - PAYOUT timeout after 2000ms for PO-55120 (attempt 1/3)
2027-03-18T10:12:06.110+07:00 INFO  c.e.p.PartnerPayoutClient - PAYOUT request: payoutId=PO-55120 accountNumber=0123456789 amount=24500000 bankCode=TECHBANK
2027-03-18T10:12:06.900+07:00 INFO  c.e.p.PartnerPayoutClient - PAYOUT response: transferId=PAY-7782 status=SUCCESS for PO-55120
2027-03-18T10:12:09.100+07:00 ERROR c.e.p.PartnerPayoutClient - PAYOUT rejected 422 for PO-55121 (attempt 1/3): beneficiary account locked
2027-03-18T10:12:10.100+07:00 ERROR c.e.p.PartnerPayoutClient - PAYOUT rejected 422 for PO-55121 (attempt 2/3): beneficiary account locked
2027-03-18T10:12:11.100+07:00 ERROR c.e.p.PartnerPayoutClient - PAYOUT rejected 422 for PO-55121 (attempt 3/3): beneficiary account locked
2027-03-18T10:12:20.000+07:00 INFO  c.e.p.PayoutBatch - batch=PO-BATCH-0918 done=12400 duplicates=86 permanentFail=42` },
    ],
    questions: [
      'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor), kèm dòng code và hậu quả trên production.',
      'Giải thích tại sao retry POST payout không an toàn khi thiếu Idempotency-Key, tại sao 422 không nên retry, và đề xuất luồng đúng: key ổn định, trạng thái PENDING/SENT/FAILED, lookup trước retry, phân loại lỗi, timeout, đối soát.',
      'Bạn yêu cầu thêm test nào trước khi approve (timeout mơ hồ, 422, 500, crash giữa gửi và lưu, đối soát)? Bạn sẽ viết comment review cho tác giả thế nào?',
    ],
    hints: [
      'Đọc theo thứ tự rủi ro: trừ tiền 2 lần (24.500.000 VND cho PO-55120) → retry 422 vĩnh viễn → timeout 2s quá ngắn so p99 8s → log lộ tài khoản/số tiền → không có trạng thái/unique/đối soát.',
      'POST /transfers tạo side effect; chỉ retry khi idempotent. Timeout mơ hồ: request đã đến và TechPay đã tạo PAY-7781 nhưng response mất, retry tạo PAY-7782. Idempotency-Key phải do client sinh và giữ nguyên giữa các retry; nếu API không hỗ trợ, tự dedup bằng unique + lookup.',
      '422 là lỗi xác thực/dữ liệu vĩnh viễn, retry không đổi kết quả; chỉ retry timeout/5xx/429 có Retry-After, backoff tăng dần + jitter, tối đa 3 lần. Timeout lấy từ p99 (ví dụ connect 3s/read 10s) hoặc async + poll. Luôn ghi trạng thái trước khi gửi và đối soát với sao kê.',
    ],
    answer: `**Tóm tắt:** PR có 2 blocker: (1) POST /v1/transfers là thao tác tạo side effect nhưng không có Idempotency-Key, rồi @Retryable 3 lần retry cả Exception; khi request đầu bị timeout sau khi TechPay đã tạo PAY-7781, retry thứ hai tạo PAY-7782 cho cùng payout PO-55120, trùng 24.500.000 VND (bank-payouts.log và sao kê chứng minh). (2) retry cả lỗi 422 "beneficiary account locked" (lỗi vĩnh viễn, không retry được) đã làm PO-55121 bị gọi 3 lần, tốn 2 request thừa và làm batch trễ; batch log ghi 86 duplicateSuspect và 42 permanentReject. Major: timeout 2000ms quá ngắn so p99 ~8s nên biến lỗi chậm thành timeout mơ hồ, tăng tải retry; log body lộ số tài khoản/số tiền; không có trạng thái/unique constraint/đối soát. Không approve; đề xuất idempotency key ổn định, phân loại lỗi retry được, timeout theo p99, trạng thái PENDING/SENT/FAILED và đối soát hằng ngày.

### Nguyên nhân gốc

- **Thao tác không idempotent:** POST /v1/transfers tạo một giao dịch ở TechPay. Client chỉ biết "chưa gửi" khi connection lỗi ngay trước khi gửi; nhưng khi read timeout 2000ms, request có thể đã đến và TechPay đã tạo PAY-7781, chỉ mất response. Không có Idempotency-Key, TechPay không có gì để nhận ra lần thứ hai là cùng một intent, nên tạo PAY-7782. Đây là lý do cổng thanh toán yêu cầu key ổn định do client sinh ra (thường là payoutId hoặc UUID persisted trước khi gửi).
- **Phân loại lỗi sai:** 422 (beneficiary account locked) là lỗi xác thực/dữ liệu vĩnh viễn: request đã được server xử lý và từ chối, retry không đổi kết quả, chỉ tốn request và thời gian. Timeout/5xx/429 mới là lỗi tạm thời hoặc mơ hồ, và chỉ retry khi operation idempotent hoặc có key. retryFor = Exception.class phủ cả 4xx.
- **Timeout quá ngắn:** p99 TechPay ~8s, cấu hình connect/read 2000ms nên nhiều request chậm bị coi là timeout mơ hồ; mỗi cái có thể tạo duplicate sau retry. Timeout phải lấy từ p99 (ví dụ connect 3000ms/read 10000ms) hoặc chuyển payout thành job async + poll trạng thái.
- **Không có trạng thái/dedup/đối soát:** không bảng payout theo request id, không unique, không trạng thái PENDING/SENT/FAILED, không đối soát với sao kê TechBank. Khi retry/trùng hoặc crash, hệ thống không biết giao dịch nào đã tồn tại, nên không thể cứu mà chỉ tạo thêm.

### Dẫn chứng (trích dòng cụ thể)

- PR-9101.md:7-11: @Retryable(... retryFor = Exception.class), "Không gửi Idempotency-Key", timeout 2000/2000, log body; PR-9101.md:19 ghi nhận 422 vẫn retry.
- PayoutClient.java:8-9: connect/read 2000ms; :17 @Retryable(... retryFor = Exception.class); :19 log body; :20-24 POST /transfers; không có header Idempotency-Key ở bất kỳ dòng nào.
- bank-payouts.log: PAY-7781 và PAY-7782 cùng payoutId=PO-55120, account=0123456789, amount=24500000, tạo lúc 10:12:04.400 và 10:12:06.500; 422 cho PO-55121 ở 09.100, 10.100, 11.100.
- app-payout.log: timeout 10:12:05.110 (attempt 1/3), request lại 10:12:06.110 (attempt 2), response PAY-7782 SUCCESS 10:12:06.900; 422 cho PO-55121 ở 09.100/10.100/11.100 (attempt 1/3, 2/3, 3/3).
- Sao kê TechBank: PAY-7781 và PAY-7782 cùng 24,500,000 VND vào 0123456789 cùng ngày → trùng 24.500.000 VND cho PO-55120.
- Batch log: batch=PO-BATCH-0918 accepted=12400 duplicateSuspect=86 permanentReject=42.

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | PR-9101.md:7-11, PayoutClient.java:17-24 | POST /v1/transfers không Idempotency-Key nhưng @Retryable 3 lần retryFor=Exception.class | Timeout mơ hồ sau khi TechPay đã tạo PAY-7781 → retry tạo PAY-7782, trùng 24.500.000 VND cho PO-55120 |
| Major | PR-9101.md:19, PayoutClient.java:17 | Retry cả 422 "beneficiary account locked" (lỗi vĩnh viễn) | PO-55121 bị gọi 3 lần, 2 request thừa; batch log 42 permanentReject; trễ batch, che lỗi thật |
| Major | PayoutClient.java:8-9 | Timeout connect/read 2000ms so p99 ~8s | Nhiều request chậm thành timeout mơ hồ → tăng retry/duplicate, không phân biệt lỗi chậm với lỗi chết |
| Major | PR-9101.md:10, PayoutClient.java:19 | Log body gồm accountNumber, amount | Rò rỉ dữ liệu nhạy cảm vào log/ELK; khó tuân thủ chính sách bảo mật |
| Major | PR-9101.md:20, toàn PR | Không có trạng thái/unique constraint/đối soát | Không biết giao dịch nào đã tồn tại; crash/retry trùng hoặc mất, không cứu được |
| Minor | PR-9101.md:5-11 | Thiếu xử lý lỗi phân loại, không có alert/duplicate | Khó phát hiện sớm; 86 duplicateSuspect và 42 permanentReject chỉ thấy sau khi batch xong |

### Cách sửa

1. **Idempotency key ổn định:** trước khi gửi, tạo/persist một key cho payout (dùng payoutId hoặc UUID lưu kèm trạng thái PENDING), gửi header {{Idempotency-Key: <key>}} (tên header theo API TechPay; nếu API không hỗ trợ, dùng reference/lookup do mình kiểm soát). Key phải giống nhau cho mọi retry của cùng payout, không sinh lại mỗi lần.
2. **Trạng thái trước khi gửi:** ghi payout PENDING + idempotency key vào DB (unique payout_id/request_id) trong transaction ngắn, commit, rồi gọi TechPay ngoài transaction. Sau khi có response, cập nhật SENT + transferId; lỗi tạm thời → FAILED/PENDING + retry; lỗi 4xx vĩnh viễn → FAILED + alert. Nếu crash giữa gửi và update, lần chạy sau xem PENDING cũ và **tra cứu TechPay theo key/reference** trước khi retry; nếu đã có thì cập nhật SENT, nếu không thì mới gửi.
3. **Phân loại lỗi:** retry chỉ lỗi tạm thời (connect/read timeout, 5xx, 429 có Retry-After) và chỉ khi operation idempotent/có key; không retry 400/401/403/404/422. Dùng exponential backoff + jitter, tối đa 3 lần, rồi FAILED + alert. Nếu TechPay hỗ trợ idempotency, bật retry cho POST có key; nếu không, không retry POST.
4. **Timeout:** đặt theo p99 (ví dụ connect 3000ms/read 10000ms) hoặc dùng job async + poll; không 2000ms. Giữ connect ngắn hơn read, có tổng thời gian giới hạn.
5. **Log/đối soát:** mask số tài khoản (chỉ 4 số cuối), không log body đầy đủ; log payoutId/transferId/key. Thêm unique index trên (payout_id, idempotency_key) và job đối soát hằng ngày: đọc sao kê TechBank, so với bảng payout, báo cáo duplicate/missing, tự chuyển trạng thái hoặc tạo ticket hoàn tiền.

~~~java
@Service
@RequiredArgsConstructor
public class PartnerPayoutClient {

    private final RestClient restClient;

    public PayoutResponse payout(PayoutRequest req, String idempotencyKey) {
        return restClient.post()
                .uri("/transfers")
                .header("Idempotency-Key", idempotencyKey)
                .body(req)
                .retrieve()
                .body(PayoutResponse.class);
    }
}
~~~

- Gọi method này từ một service có trạng thái PENDING/SENT/FAILED và retry riêng chỉ cho lỗi retryable; đừng gắn @Retryable trên method gọi ngoài transaction.
- Khi timeout mơ hồ: gọi lookup theo idempotencyKey trước; nếu TechPay trả "đã tồn tại" thì lấy transferId và cập nhật SENT, không gửi lại.
- Nếu TechPay không hỗ trợ lookup/key: dùng bảng outbox unique (payout_id) và đối soát; chấp nhận ở mức at-least-once với cơ chế dedup ở phía nhận.

### Phòng ngừa

- Mọi API tạo giao dịch tiền phải có idempotency key bắt buộc và unique constraint; coi luồng là at-least-once, thiết kế để trùng an toàn.
- Retry framework chỉ được cấu hình theo loại lỗi và độ idempotent của operation; thêm test cho timeout mơ hồ, 422, 500, 429.
- Timeout lấy từ p99 có đo lường, không mặc định 2000ms; có metric timeout/retry/duplicate và alert.
- Đối soát payout với sao kê định kỳ, unique index, trạng thái rõ ràng; runbook xử lý duplicate/hoàn tiền.
- Review checklist: POST tạo tài nguyên có key không? retry có thuộc 4xx không? timeout có p99 không? log có dữ liệu nhạy cảm không?

### Test cần thêm trước khi approve

- Test timeout mơ hồ: mock TechPay tạo PAY-7781 rồi không response; assert retry dùng lại key và chỉ có 1 PAY trong hệ thống TechPay (mock idempotency).
- Test 422: assert không retry, chỉ 1 request, trạng thái FAILED + alert.
- Test 500: assert retry có backoff/jitter và tối đa 3 lần.
- Test crash sau khi TechPay tạo giao dịch nhưng trước khi update DB: chạy lại, assert không duplicate nhờ lookup/key.
- Test đối soát: dữ liệu có duplicate/missing, assert báo cáo và trạng thái.

### Cách viết comment review

- Blocker: "POST /v1/transfers không Idempotency-Key nhưng retry 3 lần; timeout sau khi TechPay đã tạo PAY-7781 → PAY-7782 trùng 24.500.000 VND. Bắt buộc key ổn định + trạng thái PENDING/SENT/FAILED + lookup trước retry."
- Major: "retryFor=Exception.class retry 422 vĩnh viễn; PO-55121 bị gọi 3 lần. Phân loại retryable/non-retryable, không retry 4xx."
- Major: "timeout 2000ms quá ngắn so p99 8s → false timeout; tăng theo p99 hoặc async + poll."
- Minor: "log body gồm accountNumber/amount; mask tài khoản và không log đầy đủ."
- Khen phần có log transferId và unit test retry pass; đề nghị pair 30 phút về idempotency/outbox/đối soát.

> Senior tip: Với mọi lệnh tạo giao dịch ra ngoài, mình luôn hỏi ba câu: request có idempotent key không, lỗi nào retry được, và tôi biết giao dịch đã tồn tại chưa nếu response mất. Ba câu này bắt được phần lớn sự cố trừ tiền/double payout. Thêm hai thói quen: retry chỉ khi operation an toàn và phân loại 4xx/5xx rõ ràng, và đối soát định kỳ với đối tác thay vì tin vào lần gọi cuối cùng.`,
    rubric: [
      'Chỉ ra POST /v1/transfers không Idempotency-Key nhưng retry 3 lần → duplicate PAY-7781/PAY-7782, trùng 24.500.000 VND',
      'Chỉ ra retryFor=Exception.class retry 422 vĩnh viễn → PO-55121 gọi 3 lần, 2 request thừa',
      'Chỉ ra timeout 2000ms quá ngắn so p99 ~8s → false timeout mơ hồ',
      'Chỉ ra log body gồm accountNumber/amount → rò rỉ dữ liệu nhạy cảm',
      'Chỉ ra không có trạng thái/unique constraint/đối soát → không biết giao dịch đã tồn tại',
      'Đề xuất bản sửa: idempotency key ổn định, trạng thái PENDING/SENT/FAILED, lookup trước retry, phân loại lỗi, timeout p99, đối soát',
      'Đề xuất test: timeout mơ hồ, 422, 500, crash giữa gửi/lưu, đối soát',
    ],
    tags: ['code-review', 'payment', 'payout', 'retry', 'idempotency', 'timeout', 'error-handling', 'logging', 'reconciliation', 'pull-request'],
  },

  {
    id: 'lab-review-035',
    category: 'review',
    title: 'PR "UserProfileCache trong singleton @Component": HashMap chung, check-then-act và cache không bao giờ hết hạn',
    level: 'senior',
    scenario: `Bạn là Senior trong team **Profile** của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 6 pod sau load balancer). Một dev mid mở PR thêm UserProfileCache @Component singleton để cache profile theo userId, nhằm giảm tải DB khi peak 800 QPS đọc profile. PR dùng HashMap<Long, UserProfile> không lock, check-then-act (get rồi put), không TTL/maximumSize/eviction, @Scheduled(fixedRate = 300000) duyệt keySet() để log size, và snapshot() trả nguyên map ra ngoài. CI xanh (unit test 1 thread, mock repository). Sau 3 ngày production: heap ~1.8GB/pod (~900k entry/pod), có ConcurrentModificationException lúc refresh, profile cũ vẫn được trả sau khi user đổi tên, và nhiều request đọc cùng profile load DB lặp lại. Tech lead nhờ bạn review trước khi merge.`,
    artifacts: [
      { name: 'PR-8802.md', lang: 'text', content: `PR #8802  feat(profile): add in-memory UserProfileCache
Author: hoa.nguyen   Reviewers: you, lead.minh   Base: release/2027.03

## What
- @Component UserProfileCache với Map<Long, UserProfile> cache = new HashMap<>()
- get(userId): cache.get -> null thì repository.findById -> cache.put
- @Scheduled(fixedRate = 300000) refresh(): log cache.size() và duyệt keySet()
- snapshot() trả cache ra ngoài
- Không TTL, không maximumSize, không eviction, không invalidate khi update
- Unit test 1 thread, mock repository, CI xanh

## Why
Giảm tải DB cho API đọc profile khi peak 800 QPS.

## Notes
- Spring Boot 3.3, Java 21, PostgreSQL 15, 6 pod
- CI xanh: unit test 1 thread
- 3 ngày production: heap 1.8GB/pod, ~900k entry/pod, CME lúc refresh, profile cũ vẫn trả` },
      { name: 'UserProfileCache.java', lang: 'java', content: `@Component
public class UserProfileCache {

    private final UserProfileRepository repository;
    private final Map<Long, UserProfile> cache = new HashMap<>(); // line 5

    public UserProfileCache(UserProfileRepository repository) {
        this.repository = repository;
    }

    @Scheduled(fixedRate = 300000)
    public void refresh() { // line 11
        log.info("cache size={}", cache.size()); // line 12
        for (Long id : cache.keySet()) { // line 14 - duyệt keySet
            // TODO: nạp lại từ DB nếu cần
        }
    }

    public UserProfile get(Long userId) { // line 19
        UserProfile p = cache.get(userId); // line 20
        if (p == null) { // line 21
            p = repository.findById(userId).orElseThrow(); // line 22
            cache.put(userId, p); // line 23
        }
        return p;
    }

    public Map<Long, UserProfile> snapshot() { // line 28
        return cache; // line 29 - expose map mutable
    }

    public void invalidate(Long userId) { // line 32
        cache.remove(userId); // line 33 - không được gọi ở đây
    }
}

class UserProfile {
    private Long id;
    private String displayName;
    private String email;
    // getters/setters
}` },
      { name: 'profile-cache.log', lang: 'text', content: `2027-03-11T14:02:11.220+07:00 WARN  c.e.p.UserProfileCache - ConcurrentModificationException: null
java.util.HashMap$HashIterator.next(HashMap.java:...)
at c.e.p.UserProfileCache.refresh(UserProfileCache.java:14)
2027-03-11T14:03:02.000+07:00 INFO  c.e.p.UserService - update profile userId=482131 displayName=An -> An Nguyen (commit 14:03:02.400)
2027-03-11T14:03:06.500+07:00 INFO  c.e.p.ProfileController - GET /api/v1/profiles/482131 -> displayName=An (stale)
2027-03-11T14:04:10.000+07:00 INFO  c.e.p.UserProfileCache - cache miss userId=777001 thread=pipeline-1
2027-03-11T14:04:10.000+07:00 INFO  c.e.p.UserProfileCache - cache miss userId=777001 thread=pipeline-2
2027-03-11T14:04:10.150+07:00 INFO  c.e.p.UserProfileCache - loaded userId=777001 displayName=B (read before commit 14:04:10.200) thread=pipeline-1
2027-03-11T14:04:10.300+07:00 INFO  c.e.p.UserProfileCache - loaded userId=777001 displayName=B Updated (commit 14:04:10.200) thread=pipeline-2
2027-03-11T14:04:10.400+07:00 INFO  c.e.p.UserProfileCache - put userId=777001 (overwrites B Updated with B)
2027-03-11T14:05:00.000+07:00 INFO  c.e.p.ProfileController - GET /api/v1/profiles/777001 -> displayName=B (stale)
2027-03-11T14:20:00.000+07:00 ERROR c.e.p.UserProfileCache - pod=profile-3 heap=1.8GB/2GB entries=~900000 OOM risk, restart` },
      { name: 'db-profile-queries.log', lang: 'text', content: `2027-03-11T14:04:10.150+07:00 INFO  HikariPool - profile query userId=777001 (thread=pipeline-1) duration=150ms
2027-03-11T14:04:10.300+07:00 INFO  HikariPool - profile query userId=777001 (thread=pipeline-2) duration=300ms
2027-03-11T14:03:06.500+07:00 INFO  HikariPool - profile query userId=482131 duration=40ms
# metrics 2027-03-11 14:00-15:00:
# profile reads=2.4M, duplicate loads=180k, DB profile queries/min=38000 (expected ~12000)
# heap after 3 days: 1.8GB/2GB per pod, ~900000 entries/pod, GC overhead 18%
# pod=profile-3 restart at 14:20:00 due to OOM risk` },
    ],
    questions: [
      'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor), kèm dòng code và hậu quả trên production.',
      'Giải thích tại sao HashMap + check-then-act không an toàn khi nhiều thread, tại sao không invalidate/TTL/size gây dữ liệu cũ và OOM, và đề xuất bản sửa (Caffeine/AsyncCache, invalidate sau commit, DTO bất biến, không expose map, metric/test).',
      'Bạn yêu cầu thêm test nào trước khi approve (concurrency, update/read cạnh tranh, refresh/put, size/eviction, snapshot)? Bạn sẽ viết comment review cho tác giả thế nào?',
    ],
    hints: [
      'Đọc theo thứ tự rủi ro: stale data (482131 thấy "An" sau khi commit "An Nguyen"; 777001 thấy "B" sau "B Updated") → duplicate load/DB tải → CME lúc refresh → heap 1.8GB/pod và OOM → snapshot() expose map → test 1 thread không bắt được.',
      'HashMap không thread-safe: get/put/resize đồng thời có thể đọc entry cũ/mất, duyệt keySet fail-fast với ConcurrentModificationException. check-then-act (get rồi put) không atomic: 2 thread cùng miss → 2 query; load trước commit rồi put sau → last writer wins, stale "trở lại". Không single-flight.',
      'Dùng Caffeine có maximumSize/expireAfterWrite/refreshAfterWrite (hoặc AsyncCache/single-flight), invalidate sau commit (afterCommit/AFTER_COMMIT), trả DTO bất biến hoặc Map.copyOf, không expose map thô; bỏ full-scan @Scheduled hoặc snapshot keys; thêm metric/load test/concurrency test.',
    ],
    answer: `**Tóm tắt:** PR thêm cache in-memory trong singleton @Component bằng HashMap không lock; check-then-act không atomic → hai thread cùng miss sẽ load DB 2 lần (duplicate load 180k theo metrics) và nếu một thread đọc bản cũ rồi put sau, nó ghi đè bản mới → profile cũ "trở lại" vô thời hạn (user 777001). Không invalidate/TTL/size/eviction → heap 1.8GB/pod (~900k entry/pod) và nguy cơ OOM; refresh duyệt keySet trong khi thread khác put → ConcurrentModificationException; snapshot() trả map mutable cho caller. Unit test 1 thread không bắt được. Fix: Caffeine có maximumSize/expireAfterWrite/refreshAfterWrite (hoặc AsyncCache/single-flight), invalidate sau commit, trả DTO bất biến/copies, không expose map, metric và test concurrency.

### Nguyên nhân gốc

- **HashMap không thread-safe:** get/put/resize đồng thời trên cùng một map có thể đọc entry cũ hoặc mất entry, và duyệt bằng iterator fail-fast với ConcurrentModificationException khi có put ở thread khác. Java 8+ không đảm bảo "không treo" nhưng dữ liệu có thể hỏng/lost; không có synchronization hay volatile đảm bảo visibility.
- **check-then-act không atomic:** get(userId) rồi if null rồi put(userId, p) là hai thao tác riêng, có thể xen kẽ. Hai thread cùng miss → cả hai gọi repository.findById và cả hai put; cuối cùng cùng dữ liệu nếu không đổi, nhưng nếu có update song song thì thread load bản cũ có thể put sau thread load bản mới → stale "resurrection". Cũng không có single-flight để gộp load.
- **Không invalidate khi update:** service cập nhật DB nhưng cache không remove/put mới; request sau trả bản cũ. Nếu có invalidate, phải làm sau commit (afterCommit/AFTER_COMMIT) để không xoá cache trước khi commit và tránh race với load đang đi.
- **Không TTL/maximumSize/eviction:** entry tăng theo user/ID và không bao giờ rút; sau 3 ngày ~900k entry/pod, heap 1.8GB/2GB, GC overhead 18%, nguy cơ OOM/restart. Đây là memory leak chủ động bởi code.
- **Refresh duyệt keySet không an toàn:** @Scheduled chạy trong thread riêng, duyệt keySet trong khi request khác put → CME; full-scan này cũng không nạp lại dữ liệu (TODO), nên vừa lỗi vừa không có tác dụng.
- **Expose map mutable:** snapshot() trả chính cache; caller có thể put/remove/iterate map dùng chung, phá encapsulation và tạo thêm race. UserProfile cũng là object mutable; nếu caller sửa field, ảnh hưởng cache.

### Dẫn chứng (trích dòng cụ thể)

- PR-8802.md:5-10: HashMap, check-then-act, @Scheduled duyệt keySet, snapshot trả cache, không TTL/maximumSize/eviction/invalidate, unit test 1 thread; PR-8802.md:18 ghi 3 ngày production heap 1.8GB/pod/~900k entry/CME/profile cũ.
- UserProfileCache.java:5: {{new HashMap<>()}} dùng chung; :11-17: @Scheduled refresh duyệt keySet tại :14; :19-26: get → cache.get, nếu null load rồi put (check-then-act); :28-30: snapshot() trả cache; :32-34: invalidate() tồn tại nhưng không được gọi ở update.
- profile-cache.log: CME 14:02:11.220 ở UserProfileCache.java:14; update 482131 commit 14:03:02.400 nhưng GET 14:03:06.500 trả "An"; miss/put 777001 14:04:10.000-10.400, pipeline-1 đọc "B" trước commit 10.200 rồi put 10.400 ghi đè "B Updated"; GET 14:05:00 trả "B"; pod-3 heap 1.8GB/2GB/~900k entry ở 14:20:00.
- db-profile-queries.log: hai query userId=777001 (10.150, 10.300) cho cùng miss; 38.000 query/phút so kỳ vọng ~12.000; heap 1.8GB/2GB/pod, ~900k entry/pod, GC 18%, pod-3 restart 14:20:00.

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | UserProfileCache.java:19-26 | check-then-act trên HashMap không thread-safe, không single-flight | 2 thread cùng miss → 2 query/load; load cũ rồi put sau → ghi đè bản mới, profile cũ vô thời hạn (777001) |
| Blocker | UserProfileCache.java:5, 28-30 | HashMap dùng chung + snapshot() trả map mutable | Data race/CME; caller sửa map/cache; mất encapsulation |
| Major | UserProfileCache.java:5 | Không TTL/maximumSize/eviction | ~900k entry/pod, heap 1.8GB/2GB, GC 18%, OOM/restart pod-3 |
| Major | UserProfileCache.java:11-17 | @Scheduled duyệt keySet khi thread khác put | ConcurrentModificationException 14:02:11.220; refresh không hiệu quả (TODO) |
| Major | PR-8802.md:5-10, UserProfileCache.java:32-34 | Không invalidate khi update; invalidate không được gọi | 482131 vẫn thấy "An" sau commit "An Nguyen"; 777001 vẫn thấy "B" sau "B Updated" |
| Minor | PR-8802.md:10,17, UserProfileCache.java:19-26 | Unit test 1 thread, không concurrency/load test | Không phát hiện race/CME/lost update/stale; CI xanh trong khi production lỗi |

### Cách sửa

1. **Dùng cache có kiểm soát:** Caffeine {{Cache<Long, UserProfileView>}} với maximumSize (ví dụ 200.000), expireAfterWrite (ví dụ 10 phút) và refreshAfterWrite (ví dụ 5 phút), nạp bằng {{cache.get(userId, loader)}}; loader trả DTO bất biến từ DB. Caffeine xử lý concurrency/loading đúng và tự eviction. Nếu load DB chậm, dùng AsyncCache/loading cache trên executor riêng hoặc single-flight, tránh chặn thread request; đừng chứa I/O chậm trong khóa nhẹ.
2. **Invalidate sau commit:** trong service update, sau transaction commit (TransactionSynchronization.afterCommit hoặc @TransactionalEventListener(AFTER_COMMIT)) gọi cache.invalidate(userId); hoặc key gồm version/updatedAt. Tuyệt đối không put snapshot cũ sau commit. Nếu không invalidate, dùng TTL ngắn (ví dụ 1-2 phút) làm chốt an toàn.
3. **Trả DTO/copy:** dùng record {{UserProfileView}} bất biến; {{snapshot()}} trả {{Map.copyOf(cache)}} hoặc bỏ hẳn; không expose map thô. Nếu cần snapshot cho đọc, copy và ghi rõ caller không sửa được.
4. **Bỏ full-scan @Scheduled:** nếu cần refresh/warm, dùng Caffeine refreshAfterWrite hoặc job theo key cụ thể; nếu buộc duyệt, snapshot keys/iterate một cách an toàn, nhưng tốt nhất không duyệt toàn bộ.
5. **Metric/alert/test:** hit/miss, load time, eviction, entries, heap; load test 800 QPS; test concurrency (100 thread/latch) và update/read cạnh tranh; theo dõi duplicate loads.

~~~java
private final Cache<Long, UserProfileView> cache = Caffeine.newBuilder()
        .maximumSize(200_000)
        .expireAfterWrite(Duration.ofMinutes(10))
        .refreshAfterWrite(Duration.ofMinutes(5))
        .build();

public UserProfileView get(Long userId) {
    return cache.get(userId, id -> repository.findById(id)
            .map(this::toView)
            .orElseThrow(() -> new UserProfileNotFoundException(id)));
}
~~~

- {{toView}} trả record bất biến, không trả entity có lazy relation; caller không sửa được object trong cache.
- Trong service update: lưu DB, commit, sau commit invalidate theo userId; nếu cache dùng key version thì không cần invalidate nhưng phải đảm bảo version mới.
- Nếu buộc giữ ConcurrentHashMap: chỉ dùng computeIfAbsent cho derivation nhẹ/đồng bộ, không gọi DB chậm trong mapping; hoặc tạo CompletableFuture single-flight và xóa khi lỗi; không check-then-act thủ công.

### Phòng ngừa

- Cache luôn bounded + TTL; không dùng HashMap/HashTable dùng chung trong singleton; không expose collection thô.
- Mọi write path phải invalidate sau commit (hoặc version key), có test update/read cạnh tranh.
- Dùng library cache có eviction/loading đúng; nếu tự làm, có single-flight, timeout, xử lý lỗi và không block quá mức.
- Metric/alert cho hit rate, eviction, load time, entries, heap; load test và concurrency test trong CI.
- Review checklist: map nào dùng chung? có lock/atomic không? invalidate ở đâu? TTL/size? object cache có mutable? test 1 thread có đủ không?

### Test cần thêm trước khi approve

- Test concurrency: 100 thread cùng miss 1 key, latch đồng bộ, assert repository chỉ gọi 1 lần (nếu single-flight) hoặc hành vi hợp lý, không CME/lost update.
- Test update/read cạnh tranh: commit mới, đọc ngay → không thấy bản cũ (invalidate afterCommit hoặc TTL); tái hiện tình huống load cũ put sau.
- Test refresh/put: thread refresh duyệt trong khi thread khác put → không CME (hoặc bỏ refresh).
- Test size/eviction: đặt maximumSize nhỏ, đưa nhiều entry, assert eviction và heap ổn định.
- Test snapshot: caller sửa map/DTO trả về → không ảnh hưởng cache (copy/immutable).
- Test load 800 QPS: đo DB profile queries, p99, heap, eviction; so với baseline không cache.

### Cách viết comment review

- Blocker: "check-then-act trên HashMap không thread-safe; 2 thread miss → 2 query, load cũ put sau → stale vô thời hạn (777001). Dùng Caffeine/AsyncCache + single-flight, invalidate sau commit."
- Blocker: "snapshot() trả HashMap thô; caller sửa cache. Trả DTO bất biến/Map.copyOf hoặc bỏ snapshot."
- Major: "Không TTL/maximumSize/eviction → ~900k entry/pod, 1.8GB/2GB, OOM. Thêm maximumSize/expireAfterWrite/refreshAfterWrite."
- Major: "refresh duyệt keySet khi có put → CME 14:02:11.220; bỏ full-scan hoặc snapshot keys."
- Minor: "Unit test 1 thread; thêm concurrency/update/load/size test."
- Khen ý tưởng giảm tải DB và có invalidate(); đề nghị pair 45 phút về cache/concurrency/invalidation trước khi merge.

> Senior tip: Với cache trong singleton, mình kiểm tra bốn điểm theo thứ tự: collection nào dùng chung và có an toàn không, thao tác get/put có atomic/single-flight không, invalid point có sau commit không và giá trị cache có mutable không. Bốn điểm này bắt được phần lớn stale data, duplicate load và CME. Thêm hai thói quen: luôn có giới hạn kích thước/TTL để không biến cache thành memory leak, và test nhiều thread/latch thay vì chỉ unit test 1 thread — CI xanh với một thread là bằng chứng yếu rất nhiều.`,
    rubric: [
      'Chỉ ra check-then-act trên HashMap không thread-safe, không single-flight → 2 query/load và stale resurrection (777001)',
      'Chỉ ra snapshot() trả HashMap thô/mutable → caller sửa cache, mất encapsulation',
      'Chỉ ra không TTL/maximumSize/eviction → ~900k entry/pod, heap 1.8GB/2GB, OOM/restart',
      'Chỉ ra @Scheduled duyệt keySet khi có put → ConcurrentModificationException 14:02:11.220',
      'Chỉ ra không invalidate khi update (invalidate không gọi) → 482131/777001 thấy dữ liệu cũ',
      'Đề xuất bản sửa: Caffeine/AsyncCache, maximumSize/expireAfterWrite/refreshAfterWrite, invalidate sau commit, DTO bất biến/Map.copyOf, không expose map',
      'Đề xuất test: concurrency 100 thread, update/read cạnh tranh, refresh/put, size/eviction, snapshot, load 800 QPS',
    ],
    tags: ['code-review', 'cache', 'concurrency', 'hashmap', 'check-then-act', 'caffeine', 'stale-data', 'memory-leak', 'oom', 'singleton', 'pull-request'],
  },

);
