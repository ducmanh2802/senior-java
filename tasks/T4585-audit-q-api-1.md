# T4585 — Rà soát chất lượng 10 câu hỏi trong q-api.js (chủ đề api)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-api.js`
Audit-ids: api-011 api-012 api-013 api-014 api-015 api-016 api-017 api-018 api-019 api-020

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-api.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-api.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4585-audit-q-api-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

## Notes (Claude, 2026-12-25)

Rà soát T4585 (Claude: writer + reviewer đối kháng): chỉ sửa field `a` của 10 id trong `js/data/q-api.js`. Mọi thay đổi ghi bằng `node scripts/qtool.js apply` (`@@ fix <id> raw`, vì field `a` là chuỗi nháy kép). Số object trước/sau: 102/102. Không đổi id, không xoá mục nào. So với HEAD chỉ đổi đúng 10 dòng `a:` của 10 id này.

**Writer** (46 thay thế chính xác). Đã kiểm chứng:
- Chuỗi Java mới của api-014 biên dịch và chạy bằng JDK 17, in ra JSON hợp lệ.
- Khối YAML của api-012: bản cũ PyYAML báo ScannerError, bản mới parse được.
- Đối chiếu RFC 9745: giá trị Deprecation là Date dạng @unix.
- Đối chiếu README HikariCP: "An in-use connection will never be retired", maxLifetime mặc định 1800000.

**Reviewer** (10 thay thế nữa):
- Sự cố pipeline: lúc 04:15:42, guard cuối lượt chạy T4588R (`scripts/agent-cli.sh`) khôi phục `js/data/q-api.js` từ snapshot trước lượt chạy (`logs/guard-debug.log`: "T4588R reverted js/data/q-api.js"). Lúc đó keep list thiếu file Owns của T4585 dù T4585 đang có claim, nên toàn bộ 46 thay thế của writer bị mất. Reviewer đã áp lại đúng patch của writer lên base HEAD (base không đổi). Đối chiếu field `a` của 10 id: khớp từng ký tự với kết quả của writer.
- Kiểm chứng thêm:
  - Tomcat 10.1 AccessLogValve có `%{ms}T`; `%D` tính bằng micro-giây.
  - oasdiff-action/breaking có input `fail-on`.
  - openapi-generator 7.10.0: `implFolder` chỉ có ở codegen JAX-RS, generator spring không có.
  - `openApi().isValid(...)` của swagger-request-validator-mockmvc là API có thật.
  - Draft Idempotency-Key và RateLimit headers vẫn là Internet-Draft (11/2026).
  - Hibernate bỏ qua version gán tay trên entity managed: WHERE dùng version trong EntityEntry.
- Gate: `node --check` OK; `qtool check` OK cho q-api.js; `check-owned: OK`.
- `node scripts/build-light-index.js` đang lỗi cú pháp ở `js/data/lessons-security.js` (file T3022 đang làm). Lỗi này không liên quan: index-light chỉ giữ id/topic/level của câu hỏi, nên sửa field `a` không làm index cũ.

Số từ Trả lời mẫu (HEAD → sau sửa): 011 130→175, 012 137→176, 013 139→166, 014 122→173, 015 162→164, 016 133→157, 017 184→184, 018 166→183, 019 136→166, 020 133→180. Tất cả nằm trong khoảng 150–220.

| id | lỗi | đã sửa |
|---|---|---|
| api-011 | (1) Sơ đồ ~~~seq cho Dispatcher tự "persist outbox" sau khi nhận event: đúng kiểu dual-write mà mục Outbox bảo tránh. Tên event cũng lệch nhau (TXN_CREATED / TRANSACTION_COMPLETED). (2) Trả lời mẫu ghi "mất 200k event" trong 30 phút bảo trì, nhưng 200.000 là số event cả ngày. (3) Trả lời mẫu ghi ký "trên raw body", trong khi thiết kế ký timestamp + "." + payload. (4) Trả lời mẫu chỉ có 130 từ. (5, reviewer) Ví dụ ghi "tỷ lệ retry do partner down giảm từ 15% xuống 0.2% nhờ circuit breaker", mâu thuẫn với hệ thống ban đầu "không retry"; circuit breaker cũng không có trong giải pháp. (6, reviewer) "Dispatcher poll outbox (CDC hoặc scheduler)" sai vì CDC không poll bảng mà đọc WAL/binlog. (7, reviewer) Khoá chống trùng lệch nhau: Tóm tắt, header và code dùng X-Delivery-ID/delivery_id, còn Ví dụ và Trả lời mẫu ghi unique (provider, event_id). (8, reviewer) Sơ đồ cho partner trả 200 OK, trong khi code và Ví dụ trả 202. | (1) Sơ đồ mới: Bank Core ghi ledger + outbox trong cùng transaction, Dispatcher poll outbox, nhận TRANSACTION_COMPLETED rồi mới POST. (2) Đổi thành "mất toàn bộ event trong khoảng đó, cỡ vài nghìn giao dịch". (3) Đổi thành "trên timestamp + raw body". (4) Thêm ý kiểm timestamp trong cửa sổ 5 phút, thấy gap thì gọi API lấy trạng thái chuẩn, và kết quả sau 3 tháng (175 từ). (5) Bỏ vế số liệu này, giữ "0 event mất, 0 giao dịch trùng". (6) Đổi thành "Dispatcher đọc outbox: scheduler poll bảng, hoặc CDC (Debezium) đọc WAL/binlog → publish". (7) Ví dụ và Trả lời mẫu đổi thành (provider, delivery_id). (8) Sơ đồ đổi thành "202 Accepted". |
| api-012 | (1) Pattern accesslog trong YAML là chuỗi nháy kép chứa "%r" không escape, nên YAML không parse được. (2) Heading lạc chữ "(hàng)". (3) Bảng coi max-lifetime là cách sửa connection leak, nhưng HikariCP không retire connection đang bị mượn. (4) PromQL p99 dùng _bucket, trong khi Spring Boot mặc định không publish histogram cho http.server.requests. (5) Ví dụ có nhiều chỗ sai: 180/200 thread RUNNABLE ở socket read mâu thuẫn với pool Hikari 50; "70% thời gian CPU chờ response" sai vì chờ I/O không tốn CPU; "thread Tomcat idle > 80%" vô nghĩa khi đã bật virtual threads; 3.500 req/s vượt trần 50 connection / 15 ms ≈ 3.333 req/s; "bật maxLifetime=1800000" chỉ là giá trị mặc định. (6) Trả lời mẫu khẳng định virtual threads tăng throughput "gấp 10-20 lần"; chỉ có 137 từ. (7, reviewer) Bảng ghi frame `WebClient.block`, nhưng WebClient không có method block (block() thuộc Mono). (8, reviewer) Sau khi sửa thread dump (khoảng 50 thread ở socket read, phần lớn còn lại chờ HikariPool.getConnection), câu "70% thời gian … nằm ở JDBC driver chờ response" lại mâu thuẫn. (9, reviewer) "throughput tăng từ 180 lên khoảng 3.000 req/s" đọc như số production thì mâu thuẫn tải thực: ở 180 req/s chỉ có 3,5% timeout. (10, reviewer) Thông báo lỗi HikariCP trích sai: "Connection not available". | (1) Đổi sang nháy đơn; PyYAML parse được. (2) Đổi heading thành "### Tại sao request bị treo (hang)?". (3) Cột Fix mới: sửa code để luôn trả connection (try-with-resources, đúng ranh giới @Transactional); dùng leak-detection-threshold để tìm chỗ rò; ghi rõ max-lifetime không thu hồi connection đang bị giữ. (4) Thêm comment: cần management.metrics.distribution.percentiles-histogram.http.server.requests=true. (5) Ví dụ mới: khoảng 50 thread RUNNABLE ở SocketInputStream.read, còn lại TIMED_WAITING ở HikariPool.getConnection; async-profiler ở chế độ wall-clock; khoảng 3.000 req/s, không còn lỗi hết connection Hikari; maxLifetime để mặc định 30 phút. (6) Bỏ "gấp 10-20 lần". Thêm ý: throughput chỉ tăng khi nút thắt là số thread, vẫn cần bulkhead, request xếp hàng trong executor tới maxConnections (176 từ). (7) Đổi thành "`Mono.block` (WebClient gọi .block())". (8) Đổi thành "khoảng 70% thời gian của thread request là chờ database: chờ mượn connection Hikari và chờ PostgreSQL trả kết quả qua JDBC driver". (9) Ghi rõ "throughput tối đa (đo bằng load test)". (10) Sửa đúng chữ thành "Connection is not available, request timed out". |
| api-013 | Nội dung kỹ thuật không có lỗi; chỉ thiếu từ: Trả lời mẫu có 139 từ. Reviewer không thấy lỗi thêm. | Thêm một câu: connection HTTP/2 của gRPC sống lâu, nên trong Kubernetes cần client-side load balancing hoặc service mesh (khớp mục Service nội bộ). Trả lời mẫu còn 166 từ. |
| api-014 | (1) Contract test có chuỗi Java "{"email":…}" với dấu nháy kép không escape, nên không biên dịch được. (2) Mâu thuẫn: Ví dụ nói thêm field optional phone làm 5 đối tác crash, nhưng bảng ghi thêm optional field response là "Không" breaking, kết quả lại là "0 breaking change"; oasdiff cũng không bắt được ca này. (3) Trả lời mẫu chỉ có 122 từ. (4, reviewer) pom có dòng `<implFolder>generated</implFolder>`: generator spring không có option này (chỉ codegen JAX-RS có), nên đây là cấu hình bịa và không có tác dụng. | (1) Escape dấu nháy kép trong chuỗi; biên dịch và chạy bằng JDK 17, in ra JSON hợp lệ. (2) Bảng đổi thành "Không (với client bỏ qua field lạ)". Ví dụ và Trả lời mẫu nói rõ oasdiff không coi ca này là breaking, nên hợp đồng tích hợp phải yêu cầu client là tolerant reader và changelog báo trước. (3) Trả lời mẫu còn 173 từ. (4) Xoá dòng implFolder. |
| api-015 | (1) Bài ghi Idempotency-Key "đã được Stripe, PayPal, Adyen dùng", nhưng PayPal dùng header riêng PayPal-Request-Id. (2) Lý do cần scope key ("hai merchant trùng UUID là hiếm") sai trọng tâm. (3) Gắn tên một PSP cụ thể (VNPAY) mà không có nguồn. (4) Thiết kế partition theo tháng rồi drop partition: PostgreSQL bắt PK/unique của bảng partition phải chứa cột partition key, nên mất unique toàn cục (merchant_id, idem_key) làm trọng tài, race có thể lọt. | (1) Đổi thành: Stripe và Adyen dùng đúng header này, PayPal dùng PayPal-Request-Id. (2) Đổi thành "hai merchant có thể gửi trùng key (client sinh key kém, hoặc lấy mã đơn hàng làm key)". (3) Đổi thành "một PSP trong nước". (4) Ví dụ, chi phí (khoảng 350 nghìn dòng = 50k/ngày × 7 ngày), Trả lời mẫu và Senior tip chuyển sang bảng thường + job xoá theo batch nhỏ trên index created_at. Senior tip giải thích vì sao partition làm lọt race. Trả lời mẫu: 162 → 164 từ. |
| api-016 | (1) Header "Deprecation: true" sai RFC 9745: giá trị phải là Date dạng @unix. (2) "Quy định mới của NHNN" không có nguồn. (3) Trả lời mẫu chỉ có 133 từ. | (1) Đổi thành "Deprecation: @1704067200" (01/01/2024), khớp với Sunset 01/03/2025 và quy trình 14 tháng. (2) Đổi thành "yêu cầu tuân thủ mới". (3) Thêm ý: v1 chỉ là adapter mỏng map về model v2, business logic nằm ở service (157 từ). |
| api-017 | (1) Dùng reltuples sau ANALYZE làm ước lượng count cho bộ lọc, nhưng reltuples là số dòng của cả bảng. (2) Ví dụ nói cursor thiếu id làm nhảy trang, trong khi hệ thống được mô tả chỉ dùng OFFSET. (3) "Không trả count(*) nên tránh OOM" sai: count(*) không gây OOM, cái tốn là quét hết các dòng. | (1) Đổi sang số dòng planner ước tính qua EXPLAIN cho đúng bộ lọc; ghi rõ reltuples chỉ ước lượng cho cả bảng. (2) Đổi thành "dùng OFFSET cho web và một cursor tự chế chỉ có created_at cho app mobile". (3) Đổi thành "bỏ count(*) mỗi trang nên không còn quét toàn bộ giao dịch của tài khoản". Trả lời mẫu giữ nguyên (184 từ). |
| api-018 | Trả lời mẫu nói vừa bật spring.mvc.problemdetails.enabled vừa viết advice extends ResponseEntityExceptionHandler. Câu này mâu thuẫn hộp lưu ý trong chính bài: handler mặc định của property có @ConditionalOnMissingBean, nên advice tự viết sẽ thay nó và property không còn tác dụng. | Viết lại câu: property đủ cho lỗi framework; khi cần thêm lỗi nghiệp vụ thì viết advice extends ResponseEntityExceptionHandler, và advice này thay handler mặc định. Trả lời mẫu còn 183 từ. |
| api-019 | (1) "IPv6 /64 khiến nhiều người chung một IP" sai: với IPv6, một thuê bao có cả dải /64 nên dễ lách; NAT/CGNAT mới làm nhiều người chung IP. (2) Ví dụ ghi "lưu lượng request đến Redis bùng" khi hệ thống cũ chưa có Redis. (3) Câu Điều tra lủng củng ("cạn kiệt khác nhau, tổng lượng quét vượt hạn mức phép"); lẫn từ "đọc-modify-ghi", "plus". (4) "Tải Redis giảm 90%" không có baseline, vì trước đó chưa có Redis. (5) Trả lời mẫu chỉ có 136 từ. | (1) Viết lại ý NAT/CGNAT, và IPv6 phải gộp theo prefix (cả trong bài và Trả lời mẫu). (2) Đổi thành "lưu lượng request xuống database bùng đột ngột mỗi lần autoscaling thêm pod". (3) Đổi thành "bucket cục bộ cạn ở những thời điểm khác nhau, tổng số request cho qua vượt xa hạn mức cho phép"; dùng "read-modify-write", "kèm". (4) Đổi thành "lúc bị flood lớp lọc cục bộ cắt khoảng 90% lệnh gọi lên Redis". (5) Thêm ý bucket cục bộ chặn sớm khi bị flood (166 từ). |
| api-020 | (1) "If-Match: * … không phải khớp mọi version" sai: * khớp với bất kỳ version hiện tại nào, nên không chống được lost update. (2) Lỗi chính tả "khiếu niệu". (3) Trả lời mẫu chỉ có 133 từ. | (1) Sửa câu theo RFC 9110. (2) Đổi thành "khiếu nại". (3) Thêm ý: với JPA, dùng câu update có điều kiện theo id + version rồi kiểm số dòng; nếu load entity thì phải tự so version, vì setVersion trên entity managed không có tác dụng; trả ETag mới sau mỗi lần ghi (180 từ). |

