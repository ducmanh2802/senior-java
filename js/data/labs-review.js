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
);
