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
  answer: `**Tóm tắt:** PR co 3 blocker: findAll() nap 3 trieu dong vao heap (OOM, sai du lieu), CSV injection (o bat dau bang =, +, -, @), khong phan quyen (ke toan chi nhanh tai du lieu toan cong ty). Co 3 major: static SimpleDateFormat khong thread-safe, @Async khong cau hinh executor rieng (block common pool), file tam khong xoa (dia day). Co 1 minor: so tien format bang double (sai tien). Khong approve; de xuat ban sua va test cu the.

### Cac van de theo muc do

| Muc | Dong | Van de | Hau qua |
|---|---|---|---|
| Blocker | ReportService 11 | findAll() nap 3 trieu dong vao heap | OutOfMemoryError khi bao cao lon, may chu bi gay het, tat ca pod dong |
| Blocker | ReportService 19 / Transaction 5 | CSV injection (o bat dau bang =, +, -, @, chua escape) | Nguoi dung nhap note "=CMD|' /C calc'!A0" vao ghi chu; khi mo CSV bang Excel, lenh duoc chay trinh may chu |
| Blocker | ReportController 14 / ReportService 10 | Khong phan quyen (khong @PreAuthorize, khong kiem tra branchId) | Ke toan chi nhanh A tai duoc du lieu toan cong ty, voi lieu nhan vien cua chi nhanh B |
| Major | ReportService 7 | static SimpleDateFormat dung chung giua thread | SimpleDateFormat khong thread-safe; ngay thang ket qua sai ngau nhien khi nhieu user xuat cung luc |
| Major | ReportService 9 | @Async khong cau hinh executor rieng | Dung Spring common pool; task xuat bao cao dam block tat ca task async khac |
| Major | ReportService 24 | File tam khong xoa sau khi gui | Dia o day thoi gian dai, may chu khong khoi dong duoc |
| Minor | Transaction 5 | So tien format bang double | Sai tien (0.1 + 0.2 != 0.3); ke toan doi soat khong khop |

### Ban sua de xuat

~~~java
@Service
public class ReportService {

    private final TransactionRepository transactions;
    private final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Async("reportExecutor")
    public CompletableFuture<ReportFile> generateReport(String fromDate, String toDate, String branchId, String currentUserBranchId) {
        if (!currentUserBranchId.equals(branchId) && !isAdmin(currentUserBranchId)) {
            throw new AccessDeniedException("Khong duoc xem du lieu chi nhanh khac");
        }

        Stream<Transaction> stream = transactions.streamByDateRange(fromDate, toDate, branchId, 5000);

        Path tempFile = Files.createTempFile("report-", ".csv");
        try (stream;
             PrintWriter writer = new PrintWriter(new FileWriter(tempFile.toFile()))) {
            writer.println("ngay,ma_giao_dich,so_tien,loai,ghi_chu");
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

- @Async executor rieng: @EnableAsync + bean ThreadPoolTaskExecutor ten "reportExecutor" (core 4, max 8, queue 100), khong block common pool.
- Tien: dung BigDecimal, khong Double. Format setScale(2, RoundingMode.HALF_UP).
- Phan quyen: branchId lay tu security context (hien tai user), KHONG lay tu request param. @PreAuthorize("hasRole('ACCOUNTANT')") + kiem tra branchId.
- File tam: xoa luon sau khi gui hoac dung deleteOnExit() / try-with-resources.
- Streaming: fetchSize(5000) + keyset pagination (order by id, where id > lastId), khong findAll().

### Test can them truoc khi approve

- Test OOM: mock repository tra 3 trieu dong, verify khong OutOfMemoryError (dung Stream + fetch size).
- Test CSV injection: note = "=CMD|' /C calc'!A0", verify xuat duoc ngoac don ""=CMD..."".
- Test phan quyen: user chi nhanh A goi branchId = B, verify tra 403 AccessDenied.
- Test concurrency: 10 luong cung xuat bao cao, verify ngay thang khong bi sai.
- Test @Async: verify chay tren executor "reportExecutor", khong block common pool.
- Test file tam: verify file bi xoa sau khi xuat xong.
- Test tien: amount = 10.005, verify format = 10.01 (BigDecimal HALF_UP, khong double).

### Cach viet comment review

- Blocker: "findAll() nap 3 trieu dong vao heap — OOM va may chu gay het. De xuat: Stream + fetchSize(5000) hoac keyset pagination."
- Blocker: "CSV injection, o ghi chu bat dau bang = + - @ chua escape — Excel chay lenh khi mo file. De xuat: ngoac don cac o bat dau ki tu dac biet."
- Blocker: "Khong phan quyen — ke toan chi nhanh tai du lieu toan cong ty. De xuat: branchId tu security context, kiem tra @PreAuthorize."
- Major: "static SimpleDateFormat khong thread-safe — ngay thang sai ngau nhien. De xuat: DateTimeFormatter."
- Major: "@Async khong cau hinh executor rieng — block common pool. De xuat: @Async("reportExecutor") + ThreadPoolTaskExecutor rieng."

> Senior tip: Xuat bao cao ke toan la vay dem "sai tien" cua he thong. 4 quyen Then: 1) KHONG bao gio findAll() voi bang lon — luon streaming / pagination. 2) Tien luu BigDecimal, KHONG double / float. 3) CSV injection la thuc te: o bat dau bang = + - @ phai duoc escape hoac ngoac don. 4) Phan quyen kiem tra o service layer, khong chi o controller. Mot lan nhap nhap, minh thiet lap may chu bi day het o dia vi file bao cao CSV khong duoc xoa sau 2 nam chay — tu do, luon xoa file tam ngay sau khi su dung.`,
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
  scenario: `Ban la Senior trong team **Platform** cua mot he thong dat hang tren mang (Spring Boot 3.3, Java 21, PostgreSQL 15, Kubernetes 1.28, 4 pod order-service sau Ingress NGINX). Mot dev mid mo PR them Dockerfile va Kubernetes manifest (Deployment, Service, ConfigMap, Secret) cho order-service moi. CI xanh (build image, unit test pass, Trivy scan khong co CRITICAL). Tech lead nhi ban review truoc khi merge vao nhanh release hom nay; order-service xu ly don hang truc tiep lien quan den tien, downtime khong duoc phep.`,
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
  answer: `**Tom tat:** PR co 4 blocker: chay USER root (container escape), -Xmx4g vuot container limit 2Gi (OOMKilled), liveness probe goi DB (DB cham -> restart ca fleet), mat khau DB luu o ConfigMap plain text. Co 3 major: image tag latest (khong rollback duoc), replicas: 1 (khong HA), khong co graceful shutdown + preStop (request bi cat khi deploy). Co 2 minor: startupProbe goi liveness endpoint co kiem tra DB (DB ch lam startup fail lien tuc), khong co PodDisruptionBudget. Khong approve; de xuat ban sua day du.
 
### Cac van de theo muc do
 
| Muc | Dong | Van de | Hau qua |
|---|---|---|---|
| Blocker | Dockerfile 16 | USER root (comment TODO chuyen non-root nhung chua lam) | Container escape neu co CVE kernel; attacker lay duoc host root |
| Blocker | Dockerfile 20 / deployment.yaml 30 | JAVA_OPTS -Xmx4g -Xms4g ma container memory limit 2Gi | Heap 4Gi > limit 2Gi -> **OOMKilled** ngay khi khoi dong hoac duoi tai |
| Blocker | application.yml 23 | liveness probe group include: db (goi health check DB) | DB cham / chay migration -> liveness fail -> K8s restart pod -> **restart dây chuyền ca fleet**, cascade failure |
| Blocker | order-service-config.yaml 16 | Mat khau DB luu o ConfigMap plain text | Ai co quyen kubectl get cm -n production deu doc duoc mat khau DB |
| Major | deployment.yaml 18 | Image tag **latest** | Khong biet dang chay phien ban nao, khong the rollback (latest luon tro den moi nhat), supply chain attack |
| Major | deployment.yaml 8 | replicas: 1 | **Khong HA**: pod bi loi / node drain -> service downtime, khong phu hop voi order-service lien quan tien |
| Major | application.yml 4 / deployment.yaml | server.shutdown=immediate, khong co preStop hook | Deploy moi: pod bi kill ngay, request dang xu ly bi cat (connection reset), don hang mat/tien sai |
| Minor | deployment.yaml 24-33 | startupProbe goi /actuator/health/liveness (include db): DB ch lam startup fail lien tuc, pod khong the ready; readinessProbe goi /actuator/health/readiness (db,db-primary) la chuan | Startup chi nen kiem tra process (livenessState), readiness kiem tra DB; tach biet giu su co DB khong treo startup lien tuc |
| Minor | deployment.yaml | Thieu PodDisruptionBudget | Rolling update / node maintenance co the kill het pod cung luc -> downtime |
 
### Ban sua de xuat
 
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
 
# Dung MaxRAMPercentage de JVM tu tinh heap dua tren container limit
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:InitialRAMPercentage=50.0 -Djava.security.egd=file:/dev/./urandom"
 
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
~~~
 
**deployment.yaml (tag co dinh, replicas > 1, probe dung, preStop, graceful shutdown, PDB):**
 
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
        image: registry.example.com/order-service:v1.2.3   # tag co dinh (semver)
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
              command: ["sh", "-c", "sleep 10"]  # cho Ingress cap nhat endpoint, drain request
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
 
**application.yml (shutdown=graceful, probe group khac biet):**
 
~~~yaml
server:
  port: 8080
  shutdown: graceful                            # quan trong: drain request truoc khi dung
 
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
          include: livenessState               # chi kiem tra process song, KHONG goi DB
        readiness:
          include: db,db-primary               # kiem tra DB de biet san sang phuc vu
~~~
 
**ConfigMap (KHONG co mat khau, chi chua cau hinh khong nhay cam):**
 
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
        # password lay tu Secret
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
 
**Secret (chi chua mat khau, KHONG luu o ConfigMap):**
 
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
 
- **JVM tuning**: {{-XX:MaxRAMPercentage=75.0}} tu dong dat heap = 75% container memory limit (2Gi -> ~1.5Gi heap), con lai cho Metaspace, Code Cache, thread stack, off-heap. {{-XX:InitialRAMPercentage=50.0}} de khoi dong nhanh hon. Khong bao gio hard-code -Xmx/-Xms trong K8s.
- **Probe**: {{management.endpoint.health.probes.enabled=true}} bat probes. Liveness group {{include: livenessState}} (chi kiem tra process, khong goi DB). Readiness group {{include: db}} (kiem tra DB). Startup probe dung liveness endpoint de cho phep khoi dong lau hon.
- **Graceful shutdown**: {{server.shutdown=graceful}} + {{terminationGracePeriodSeconds: 30}} + {{preStop: sleep 10}}. Quy trinh: SIGTERM -> preStop sleep 10s (Ingress cap nhat, khong gui request moi) -> Spring Boot graceful shutdown (ngung nhan request moi, cho request dang xu ly hoan thanh toi da 20s) -> SIGKILL.
- **Image tag**: Luon dung semver co dinh (v1.2.3), khong bao gio {{latest}}. CI/CD gan tag tu Git tag.
- **Replicas**: Toi thieu 3 cho HA, RollingUpdate maxUnavailable=0 (luon co pod san sang).
- **PodDisruptionBudget**: {{minAvailable: 50%}} dam bao rolling update / node maintenance khong kill het pod.
 
### Test can them truoc khi approve
 
- **Build & scan**: Docker build -> Trivy scan khong CRITICAL/HIGH -> chay container local kiem tra {{ps aux}} la user 1000, khong phai root.
- **OOM test**: Dat container memory limit 2Gi, chay load test 150 orders/s 10 phut -> verify khong OOMKilled, heap usage ~1.5Gi (MaxRAMPercentage hoat dong).
- **Probe test**: Mock DB cham (sleep 5s) -> verify liveness KHONG fail (chi ping), readiness fail (K8s khong gui traffic), startup fail neu qua 150s.
- **Graceful shutdown test**: Deploy canary, goi API don hang, rolling update -> verify 0 request bi cat (connection reset), tat ca tra 200/201.
- **Rollback test**: Deploy tag v1.2.4 loi, rollback ve v1.2.3 bang {{kubectl rollout undo}} -> verify service binh thuong trong < 30s.
- **Security test**: {{kubectl get cm order-service-config -n production -o yaml}} -> khong co password. {{kubectl get secret order-service-secrets -n production -o yaml}} -> co password (base64 encoded).
- **PDB test**: {{kubectl drain node-x --ignore-daemonsets --delete-emptydir-data}} -> verify it nhat 2/3 pod van chay.
 
### Cach viet comment review
 
- Blocker: "Dockerfile USER root -> container escape risk. **Bat buoc** chuyen sang {{USER 1000:1000}} (non-root user da tao o build stage)."
- Blocker: "JAVA_OPTS -Xmx4g ma container limit 2Gi -> OOMKilled luon. Dung {{-XX:MaxRAMPercentage=75.0}} de JVM tu tinh heap dua tren limit."
- Blocker: "Liveness probe group include: db -> DB cham lam restart ca fleet. Liveness chi kiem tra process song ({{include: livenessState}}), readiness moi kiem tra DB."
- Blocker: "Mat khau DB o ConfigMap plain text -> ai co get cm deu doc duoc. **Bat buoc** chuyen sang Secret, ConfigMap chi chua cau hinh khong nhay cam."
- Major: "Image tag latest -> khong rollback duoc, supply chain risk. Dung semver tag (v1.2.3) tu CI/CD."
- Major: "replicas: 1 -> khong HA. Toi thieu 3, RollingUpdate maxUnavailable=0."
- Major: "server.shutdown=immediate + khong preStop -> request dang xu bi cat. Dung shutdown=graceful + terminationGracePeriodSeconds=30 + preStop sleep 10s."
- Minor: "startupProbe goi liveness endpoint co kiem tra DB (DB ch lam startup fail lien tuc). Startup chi kiem tra process (livenessState), readiness kiem tra DB (db)."
- Minor: "Thieu PodDisruptionBudget. Them PDB minAvailable=50% cho rolling update an toan."
 
> Senior tip: **K8s cho Java Spring Boot** - 5 dieu luat sat: 1) **Luon chay non-root** (USER 1000:1000), readOnlyRootFilesystem=true neu co the. 2) **JVM heap tu container limit** ({{-XX:MaxRAMPercentage=75.0}}), KHONG hard-code -Xmx. 3) **Liveness khac Readiness**: liveness = process song (livenessState), readiness = san sang phuc vu (DB, cache). 4) **Graceful shutdown bat buoc** cho service co state/request: shutdown=graceful + preStop sleep + terminationGracePeriodSeconds. 5) **Secret rieng biet ConfigMap**, image tag semver, replicas >= 3 + PDB. Mot lan minh quan ly cluster, dev dat -Xmx4g trong limit 2Gi, deployment tag latest, replicas=1 -> sau deploy ca fleet OOMKilled, rollback khong duoc vi latest da cap nhat, downtime 45 phut, mat 2000 don hang. Tu do, checklist tren thanh "bat buoc" cho moi PR infra.`,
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
  scenario: `Ban la Lead trong team **Ticketing** cua mot he thong ban ve su kien (Spring Boot 3.3, Java 21, PostgreSQL 15, Redis 7, 4 pod sau load balancer). Mot dev senior mo PR them API dat ve flash sale: 1.000 ve, moi user chi duoc dat 1 ve, het ve thi tra sold out. CI xanh (unit test pass). Tech lead nhi ban review truoc khi merge vao nhanh release hom nay; flash sale diem cao ~5.000 request/giay, sai so luong ve la sai tien truc tiep.`,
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
  answer: `**Tom tat:** PR co 4 blocker: check-then-act tren Redis/DB (race condition qua 4 pod: over-selling, mat ve), synchronized chi hieu luc trong 1 pod (4 pod van race neu dung), publish Kafka event TRUOC commit (rollback -> inconsistency), khong co unique constraint (userId, eventId) -> mot user dat duoc nhieu ve. Co 2 major: OptimisticLockException bat duoc nhung tra ve 500 khong retry, Event entity thieu @Version (lost update tren remainingTickets). Co 1 minor: test Mockito khong bat duoc loi concurrency/transaction thuc te. Khong approve; de xuat ban sua va test integration.
 
### Cac van de theo muc do
 
| Muc | Dong | Van de | Hau qua |
|---|---|---|---|
| Blocker | Service 16-19, 28 | Check-then-act: doc Redis remaining, kiem tra > 0, sau do decrement | **Race condition**: 5.000 req/s doc cung gia tri 1000, deu giam -> over-selling (ban qua 1.000 ve) hoac mat ve |
| Blocker | Service 11-12 | @Transactional tren bookFlashSale nhung logic check-then-act ngoai DB | Transaction khong bao gom check Redis -> khong the rollback neu loi sau decrement |
| Blocker | Service 46 | @Transactional(readOnly = true) tren getRemainingTickets **nhung method nay khong duoc goi de ghi** (ok), tuy nhung **bookFlashSale khong co readOnly** -> van de nho hon. Van de that: **bookFlashSale co @Transactional nhung goi kafka.send TRONG transaction** | Kafka send truoc commit -> event duoc publish, sau do transaction rollback (vi loi DB) -> **inconsistency: he thong khac nhan event da dat ve ma DB khong co ve** |
| Blocker | Service 40-41 | kafka.send() TRONG @Transactional (truoc commit) | Publish event truoc commit -> neu rollback sau do, event da bay di -> **du lieu khong dong bo giua he thong** |
| Blocker | PR Notes / Ticket entity | Khong co **unique constraint (userId, eventId)** tren bang Ticket | Mot user goi API nhieu lan (hoac retry) -> luu nhieu Ticket cung eventId/userId -> **dat duoc nhieu ve** |
| Major | Ticket entity | Event entity **thieu @Version** tren remainingTickets | Cap nhat remainingTickets bang {{event.setRemainingTickets(...) + save()}} -> lost update khi dong thoi (check-then-act tren DB fallback) |
| Major | Service 35-37 / Exception handling | @Version tren Ticket bat OptimisticLockException nhung **khong co retry logic** | Race condition tren Ticket -> ném OptimisticLockException -> tra ve 500 cho user -> **user that bai ma ve con lai van co** |
| Minor | Test | Unit test Mockito mock Redis/DB/Kafka -> **khong bat duoc loi concurrency, transaction, race condition thuc te** | CI xanh nhung production sai so luong ve |
 
### Ban sua de xuat
 
**Phuong an 1: Atomic DB update (khuyen nghi cho chinh xac cao, don gian):**
 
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
        // 1. Atomic DB update: chi giam neu remaining_tickets > 0, tra ve so dong bi anh huong
        int updated = jdbc.update(
            "UPDATE events SET remaining_tickets = remaining_tickets - 1 " +
            "WHERE id = ? AND remaining_tickets > 0",
            eventId
        );
        if (updated == 0) {
            return new TicketResult(null, "SOLD_OUT");
        }

        // 2. Luu Ticket (unique constraint (user_id, event_id) se chong duplicate)
        Ticket ticket = new Ticket(eventId, userId);
        try {
            tickets.saveAndFlush(ticket);   // flush de bat unique constraint violation ngay
        } catch (DataIntegrityViolationException e) {
            // User da dat ve -> rollback transaction, remaining_tickets da giam -> can compensate
            // De phong: kiem tra truoc khi save (SELECT 1 FROM tickets WHERE user_id=? AND event_id=? FOR UPDATE)
            throw new DuplicateBookingException("User da dat ve cho su kien nay");
        }

        // 3. Gui event sau commit (neu transaction rollback, Kafka khong duoc gui)
        eventPublisher.publishEvent(new TicketBookedEvent(ticket));

        // 4. Cap nhat Redis cache (async, eventual consistency OK)
        String key = "flash:sale:" + eventId + ":remaining";
        redis.opsForValue().decrement(key);

        return new TicketResult(ticket.getId(), "BOOKED");
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publishBookingEvent(TicketBookedEvent event) {
        Ticket ticket = event.getTicket();
        kafka.send("ticket.booked", ticket.getEventId().toString(),
                "{\"ticketId\":" + ticket.getId() + ",\"userId\":" + ticket.getUserId() + "}");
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
 
**Phuong an 2: Redis Lua script (toc do cao) + DB async reconcile:**
 
~~~java
// Lua script: DECR neu remaining > 0, tra ve remaining moi (hoac -1 neu het)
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
 
    // Luu Ticket (unique constraint chong duplicate)
    Ticket ticket = new Ticket(eventId, userId);
    try {
        tickets.saveAndFlush(ticket);
    } catch (DataIntegrityViolationException e) {
        // Compensate: increment lai Redis (best effort)
        redis.opsForValue().increment(key);
        throw new DuplicateBookingException("User da dat ve");
    }
 
    return new TicketResult(ticket.getId(), "BOOKED");
}
 
// Worker rieng (Scheduler @Scheduled moi 30s) dong bo Redis -> DB:
// UPDATE events SET remaining_tickets = ? WHERE id = ? (lay tu Redis)
~~~
 
**Phuong an 3: Pessimistic lock (SELECT ... FOR UPDATE) - dung khi can logic phuc tap trong transaction:**
 
~~~java
@Transactional
public TicketResult bookFlashSale(Long eventId, Long userId) {
    // Khoa dong Event de check + giam remaining
    Event event = events.findByIdForUpdate(eventId).orElseThrow(); // SELECT ... FOR UPDATE
    if (event.getRemainingTickets() <= 0) {
        return new TicketResult(null, "SOLD_OUT");
    }
    event.setRemainingTickets(event.getRemainingTickets() - 1);
    events.save(event);
 
    // Unique constraint chong duplicate user
    Ticket ticket = new Ticket(eventId, userId);
    tickets.saveAndFlush(ticket);
 
    return new TicketResult(ticket.getId(), "BOOKED");
}
 
// Event entity can @Version de JPA khoa toi uu (optimistic) hoac FOR UPDATE (pessimistic)
@Entity
public class Event {
    @Id private Long id;
    private String name;
    private int totalTickets;
    private int remainingTickets;
    @Version private Long version;   // BAT BUOC cho optimistic lock
    // getters/setters
}
 
@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Event e WHERE e.id = :id")
    Optional<Event> findByIdForUpdate(@Param("id") Long id);
}
~~~
 
**Cau hinh chung bat buoc:**
- **Unique constraint**: {{ALTER TABLE tickets ADD CONSTRAINT uk_ticket_user_event UNIQUE (user_id, event_id);}}
- **Event @Version**: Bat buoc cho optimistic lock JPA.
- **Publish event SAU commit**: Dung {{@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)}} hoac **Outbox pattern** (luu event vao bang outbox trong cung transaction, worker doc outbox -> publish Kafka).
- **Retry OptimisticLockException**: Dung {{RetryTemplate}} voi {{ExponentialBackOffPolicy}} (max 3 lan, initialInterval=50ms) cho cac van de optimistic lock.
- **Idempotency key**: Client gui header {{Idempotency-Key}} (userId:eventId:requestId), server luu va kiem tra truoc khi xu ly.
 
### Test can them truoc khi approve
 
- **Integration test Testcontainers PostgreSQL + Redis + Kafka (Testcontainers Kafka)**: 500 thread goi cung luc bookFlashSale(1L, userId) -> verify tong so ve BOOKED = 1000, khong over-selling, khong user nao dat duoc > 1 ve.
- **Test unique constraint**: Goi 2 lan cung userId/eventId -> lan 2 tra DuplicateBookingException, tong ve = 1.
- **Test sold out**: Goi 1.001 lan -> 1.000 BOOKED, 1 SOLD_OUT.
- **Test event publish sau commit**: Mock Kafka, verify kafka.send CHI goi sau khi transaction commit (su dung TransactionSynchronizationManager hoac verify AFTER_COMMIT listener).
- **Test OptimisticLockException retry**: Mock repository nem OptimisticLockException 2 lan sau do thanh cong -> verify retry 3 lan tra ve BOOKED.
- **Test Redis Lua script atomic**: Chay 5.000 req/s vao Redis Lua -> verify DECR atomic, khong over-decrement.
- **Load test k6/JMeter**: 5.000 req/s sustained 30s -> verify p99 < 200ms, 0 error, so ve chinh xac 1000.
- **Chaos test**: Kill DB giua chua commit -> verify event KHONG duoc publish (AFTER_COMMIT).
 
### Cach viet comment review
 
- Blocker: "check-then-act tren Redis (doc remaining, kiem tra, decrement) -> race condition 5.000 req/s over-selling. **Bat buoc** dung atomic operation: DB {{UPDATE ... WHERE remaining > 0}} tra row count, HOAC Redis Lua script DECR+check atomic."
- Blocker: "kafka.send() TRONG @Transactional truoc commit -> event publish nhung rollback sau do -> inconsistency. Di chuyen publish sang {{@TransactionalEventListener(phase = AFTER_COMMIT)}} hoac Outbox pattern."
- Blocker: "Khong co unique constraint (userId, eventId) tren bang Ticket -> mot user dat nhieu ve. **Them unique constraint** la rung chuoi cuoi cung."
- Blocker: "synchronized chi hieu luc 1 pod, 4 pod van race. Xoa synchronized, dung atomic DB / Redis Lua."
- Blocker: "@Transactional(readOnly=true) tren getRemainingTickets OK, nhung bookFlashSale goi kafka.send trong transaction -> vi pham transaction boundary."
- Major: "Event entity thieu @Version -> lost update tren remainingTickets. Them @Version."
- Major: "OptimisticLockException bat duoc nhung khong retry -> user nhan 500. Them RetryTemplate (max 3, backoff 50ms) cho optimistic lock."
- Minor: "Unit test Mockito khong bat duoc loi concurrency. Yeu cau integration test Testcontainers + k6 load test."
 
> Senior tip: **Flash sale / limited inventory** - 4 chot chuot: 1) **Atomic operation la vua**: {{UPDATE ... SET remaining = remaining - 1 WHERE remaining > 0}} (DB) hoac Redis Lua {{DECR + check}} - KHONG BAO GIO check-then-act. 2) **Unique constraint la rung chuoi cuoi cung** tren (userId, eventId) - DB luon chinh xac. 3) **Publish event SAU commit** (AFTER_COMMIT listener / Outbox) - khong bao gio publish trong transaction. 4) **Retry voi backoff** cho OptimisticLockException / Deadlock. Minh tung xu ly su co flash sale 10.000 ve, dev dung check-then-act Redis + synchronized -> over-selling 2.300 ve, phan tien hoan tra mat 2 tuan. Tu do, quy tac "atomic DB update + unique constraint + after-commit event" thanh tieu chuan bat buoc cho moi PR ticketing.`,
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
);
