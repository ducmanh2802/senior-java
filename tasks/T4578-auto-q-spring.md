# T4578 — 3 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-spring-data.js`
After: T4552

Thêm **3 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: Spring Boot auto-configuration hoạt động thế nào và cách viết starter nội bộ cho 20 service, @ConfigurationProperties + validation, observability với Micrometer: đặt tên metric và tag tránh high cardinality.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

## Notes (Claude, 2026-12-24)

- Đã thêm 3 câu topic spring vào js/data/q-spring-data.js: spring-185 (senior), spring-186 (senior), spring-187 (lead). Số object 378 → 381 (spring 173 → 176). git diff +216/-0, chỉ có 3 id mới.
- spring-185: auto-configuration bị component scan nhặt nhầm (`@ComponentScan("com.acme")` khai báo tay trong service cũ).
  - Cơ chế: `AutoConfigurationImportSelector` là `DeferredImportSelector`, chạy sau cấu hình của app. File `.imports` thay `spring.factories` từ Boot 3.0. Exclude chỉ gỡ tên khỏi danh sách. Lọc nhanh bằng `spring-autoconfigure-metadata.properties`. Sắp xếp theo tên, rồi `@AutoConfigureOrder`, rồi before/after.
  - Khi bị quét: `@ConditionalOnBean(DataSource)` luôn false; exclude và after mất tác dụng; bean auto-config mang tên ngắn thay vì tên đầy đủ.
  - `AutoConfigurationExcludeFilter` chỉ che chính class auto-config, class lồng nhau vẫn bị quét.
  - Boot 4 đổi package auto-config: `afterName` trỏ tên cũ bị bỏ qua, không có log.
  - Không trùng: spring-099 bàn thứ tự `@Bean` và `@AutoConfigureAfter`; spring-030/060 chỉ có một dòng "đừng component scan"; các câu 040/105/108/115/116/119/122/146/149/152/155/168 bàn imports, `@Conditional`, versioning, multi-module.
- spring-186: fail-fast cho properties của starter qua 3 sự cố.
  - (A) Key gõ sai bị bỏ qua vì `ignoreUnknownFields` mặc định `true`.
  - (B) `@Validated` bị bỏ qua im lặng khi lúc chạy thiếu API `jakarta.validation`.
  - (C) Biến service link của Kubernetes `ACME_AUDIT_PORT=tcp://...` bind vào `acme.audit.port`, app chết lúc khởi động.
  - Cách sửa: compact constructor của record làm lớp kiểm tra luôn chạy; `ignoreUnknownFields = false` (không xét env và system property); configuration processor; khai deprecation trong metadata; chạy `spring-boot-properties-migrator`; `enableServiceLinks: false`.
  - Trùng một phần: spring-084 đã có ý cơ bản "ignoreUnknownFields = false để bắt key gõ sai". Câu 186 giữ lại vì đi sâu hơn: nguồn env/system property không bị kiểm, bẫy prefix dùng chung, thiếu Bean Validation lúc chạy, service link của K8s. Không trùng nested `@Valid`, validation group, cross-field, binding Map/List (050/106/113/117/120/123/147/150/153/156/167/169).
- spring-187 (lead): cardinality của `http.client.requests`.
  - Tag `uri` lấy từ template và đã bỏ host; `client.name` là host thật, nên mỗi shop một subdomain là mỗi shop một giá trị.
  - `max-uri-tags` (mặc định 100) chỉ chặn `uri`, và deny im lặng cả meter hợp lệ đến sau.
  - Sửa bằng `ClientRequestObservationConvention`: gom host thành tên đối tác, đẩy host thật sang high-cardinality (chỉ vào trace).
  - Histogram mặc định 68 bucket, tức 72 series cho mỗi tổ hợp tag; guardrail gồm `sample_limit`, `scrape_samples_scraped`, mốc SLO.
  - Không trùng: các câu 107/114/118/121/124/148/151/154/157/170 chỉ bàn tag phía server, userId, đặt tên chung, exemplar, CI gate.
- Writer đã kiểm chứng: chạy thật trên Boot 4.1.2 / Spring 7.0.10 / Micrometer 1.17.2 với JDK 17; đối chiếu mã nguồn Boot 3.5.x và docs.spring.io. Không thêm refs. Đã chạy lại build-light-index.js.
- Review đối kháng (Claude). Tự viết code thí nghiệm riêng, chạy trên jar Boot 4.1.2 / Spring 7.0.10 / Micrometer 1.17.2 có trong ~/.m2 với JDK 17, và đọc bytecode bằng javap:
  - 185, đúng hết, không phải sửa.
    - `@ComponentScan` khai tay: `AuditSink` mất; bean auto-config tên `acmeAuditAutoConfiguration`; /conditions ghi "did not find any beans of type javax.sql.DataSource".
    - Thêm `spring.autoconfigure.exclude`: report ghi ở Exclusions nhưng bean vẫn còn.
    - `@SpringBootApplication` đặt ở `com.acme`: class lồng nhau bị quét, `AuditSink` mất.
    - `afterName` trỏ tên Boot 3: bị bỏ qua, không có log kể cả ở DEBUG. Không jar 4.1.2 nào có file `AutoConfiguration.replacements`.
    - `DataSourceAutoConfiguration` nằm ở `org.springframework.boot.jdbc.autoconfigure`. Sorter sắp xếp theo tên, rồi order, rồi before/after. Candidate chỉ đọc từ `ImportCandidates`.
  - 186:
    - `ignoreUnknownFields = false` chặn key gõ sai trong file và command line, không chặn env và `-D`.
    - Thiếu API lúc chạy: `table=null` lọt im lặng. Có API mà thiếu provider: báo "The Bean Validation API is on the classpath but no implementation could be found".
    - Biến `ACME_AUDIT_PORT`: banner có `Origin: System Environment Property "ACME_AUDIT_PORT"`.
    - Tên bean `configurationPropertiesValidator` đúng.
  - 187:
    - Tag `uri` cho template / nối chuỗi / `URI` (ra `none`) và `client.name` = host: đúng.
    - `maximumAllowableTags(uri, 3)` deny cả `/orders/{id}`: đúng.
    - Convention trong đáp án biên dịch và chạy đúng.
    - Histogram mặc định 68 bucket từ 1 ms tới 30 s: đúng.
    - `management.metrics.web.client.max-uri-tags` mặc định 100; filter log WARN một lần, câu log kết thúc bằng "Are you using 'uriVariables'?".
    - `spring-boot-starter-webmvc` 4.1.2 không kéo `spring-boot-restclient`.
- Lỗi reviewer đã sửa (qtool apply, chỉ trong id của task):
  1. spring-186, bước 4: lỗi từ compact constructor không có dòng Property/Value/Origin, chỉ có prefix, class và Reason; Origin chỉ hiện khi giá trị có nguồn. Đã viết lại câu.
  2. spring-187, Tóm tắt: thêm tag `error` (do `DefaultMeterObservationHandler` của Micrometer thêm vào).
  3. spring-187, Trả lời mẫu: thêm `error` vào danh sách tag.
  4. spring-187, Ví dụ đời thực: 2,07 triệu là cả họ metric (72 series/tổ hợp); riêng `_bucket` (69 series/tổ hợp) khoảng 1,99 triệu.
- Sau sửa: 381 object (spring 176), không đổi. Độ dài đáp án 5831 / 5878 / 6402 ký tự; cả ba là câu tình huống, AGENTS mục 6 cho phép dài hơn 5000. Trả lời mẫu 157 / 164 / 168 từ. follow 3 / 3 / 3. Không có backtick, `${` hay ký tự CJK. Số dấu `~~~` chẵn.
- Gate: qtool check OK; build-light-index chạy lại; check-owned OK; validate.js "OK — không có lỗi.".

**Reviewer đối kháng đã sửa 4 lỗi:**
- spring-186, mục 'Binder làm gì', bước 4: đáp án viết lỗi ở bước 2 hoặc 3 đều cho banner ghi property, giá trị và Origin. Chạy thật trên Boot 4.1.2 thì exception từ compact constructor chỉ ra 'Failed to bind properties under acme.audit to ...: Reason: IllegalArgumentException ...', không có dòng Property/Value/Origin. Lỗi JSR-380 thì có Property/Value, còn Origin chỉ hiện khi giá trị có nguồn. Đã viết lại câu cho đúng hai trường hợp và thêm ý 'message phải tự ghi tên key'.
- spring-187, Tóm tắt: danh sách tag của http.client.requests viết như danh sách đủ nhưng thiếu tag error. Chạy thật thấy meter có error=none, do DefaultMeterObservationHandler của Micrometer thêm vào. Đã thêm 'Micrometer thêm tag {{error}} khi ghi Timer'.
- spring-187, Trả lời mẫu: 'tag metric gồm method, uri, status, outcome, exception và client.name' sửa thành '..., exception, error và client.name'. Số từ 167 thành 168.
- spring-187, Ví dụ đời thực: con số 2,07 triệu series được gán cho riêng http_client_requests_seconds_bucket, nhưng phép nhân dùng 72 series/tổ hợp, đã gồm _count, _sum, _max. Đã tách ra: cả họ metric khoảng 2,07 triệu, riêng _bucket (69 series/tổ hợp) khoảng 1,99 triệu. Con số mới khớp với câu hỏi ('phần tăng gần như toàn bộ là _bucket').

**Còn mở / đề xuất:**
Lỗi có sẵn ở các id khác trong q-spring-data.js, ngoài phạm vi task nên chưa sửa:
- spring-151 (dòng 'Histogram bucket mặc định không đủ') và spring-157 (mục 'Histogram bucket tùy chỉnh') ghi bucket mặc định của Micrometer là [0.005 … 10] giây. Đó là bucket mặc định của Prometheus client_java. Micrometer mặc định 68 bucket từ 1 ms tới 30 s (đã đo trên 1.17.2).
- spring-118 và spring-121 gọi bucket mặc định của Micrometer là 'tuyến tính mịn': sai.
- spring-154 viết bucket mặc định 'nhảy 1s, 2s, 4s' quanh 200 ms: sai.
- spring-169 viết 'Không có annotation @DefaultValue trên @ConfigurationProperties': sai. org.springframework.boot.context.properties.bind.DefaultValue có tồn tại, và đã biên dịch, chạy được trong thí nghiệm.
- Nên mở task sửa riêng cho các id trên.
- validate.js báo related-index.js và search-index.js đã cũ. Hai file này do integrator sinh lại, task không được phép đụng.

