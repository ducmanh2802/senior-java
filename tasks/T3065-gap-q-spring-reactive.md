# T3065 — 4 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`

Thêm **4 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — Reactive (WebFlux/Reactor/R2DBC) là nhánh lớn của roadmap.sh Spring Boot và Baeldung Reactive; ngân hàng chỉ có câu 'MVC hay WebFlux', 0 bài học, 0 câu R2DBC.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Reactor từ gốc: assembly vs subscription, cold vs hot, flatMap vs concatMap vs flatMapSequential (thứ tự, concurrency), vì sao 'nothing happens until you subscribe'.
- Scheduler: publishOn vs subscribeOn, gọi API blocking (JDBC, SDK cũ) trong event loop làm treo Netty — phát hiện bằng BlockHound, sửa bằng Schedulers.boundedElastic hoặc tách service.
- Backpressure và xử lý lỗi: onBackpressureBuffer/Drop, limitRate, retryWhen(Retry.backoff), timeout; test bằng StepVerifier + virtual time.
- (lead) R2DBC + transaction reactive (TransactionalOperator), Context propagation (Reactor Context, Micrometer context-propagation cho traceId/MDC) và khi nào nên quay về MVC + virtual threads.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): spring-012, spring-044 (MVC vs WebFlux vs virtual threads), kotlin-017/-025 (Flow vs Reactor), claude-044 (SSE).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 1 mid, 2 senior, 1 lead. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-spring-data.js`).

## Luật
- Đọc AGENTS.md trước (mục 4–6) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 4 câu hỏi reactive vào cuối `js/data/q-spring-data.js` (id nối tiếp max spring-124):
  - `spring-125` (mid): Reactor từ gốc — assembly vs subscription, cold vs hot, flatMap vs concatMap vs flatMapSequential (thứ tự/concurrency), vì sao "nothing happens until you subscribe".
  - `spring-126` (senior): Scheduler — publishOn vs subscribeOn, blocking call (JDBC/AWS SDK v1) trên event loop làm treo Netty, phát hiện bằng BlockHound, sửa bằng boundedElastic / tách service MVC + virtual thread.
  - `spring-127` (senior): Backpressure (onBackpressureBuffer/Drop/Latest, limitRate) + xử lý lỗi retryWhen(Retry.backoff)/timeout + test StepVerifier với virtual time.
  - `spring-128` (lead): R2DBC + TransactionalOperator (transaction reactive), Reactor Context + Micrometer context-propagation cho traceId/MDC, và khi nào quay về MVC + virtual threads.
- Mỗi câu theo mục 4–6: **Tóm tắt:** → cơ chế từng bước và VÌ SAO → code ≤30 dòng / bảng trade-off → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` → `> Senior tip:`; `follow` 3 câu; có `refs` (đã kiểm bằng check-links, các link của spring-125..128 đều OK; 4 link hỏng còn lại thuộc câu khác jpa-066/jpa-067/spring-124).
- Góc mới, không trùng spring-012/spring-044 (MVC vs WebFlux vs virtual threads) — 4 câu này đi sâu vào Reactor core, Scheduler/BlockHound, backpressure/test, R2DBC/Context.
- Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (spring: 113 → 117 câu). Không commit.
Reviewed-by: kilo (T3065R)
