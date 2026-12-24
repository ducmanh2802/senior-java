# T4584 — Sửa 6 câu spring nói sai về histogram bucket mặc định của Micrometer và @DefaultValue

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-spring-data.js`
After: T4578

## Bối cảnh
Reviewer của T4578 đã chạy thử trên Micrometer 1.17.2 / Spring Boot 4.1.2 và thấy lỗi có sẵn trong các câu cũ. Các câu này nằm ngoài phạm vi T4578 nên chưa sửa:
- **spring-151** (dòng "Histogram bucket mặc định không đủ") và **spring-157** (mục "Histogram bucket tùy chỉnh") ghi bucket mặc định của Micrometer là [0.005 … 10] giây. Thực ra đó là bucket mặc định của Prometheus client_java (0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1, 2.5, 5, 7.5, 10). Với Timer bật `publishPercentileHistogram`, Micrometer lấy bucket từ bộ giá trị dựng sẵn (`PercentileHistogramBuckets`), lọc trong khoảng `minimumExpectedValue` (mặc định 1 ms) tới `maximumExpectedValue` (mặc định 30 s): khoảng 68 bucket, cộng `+Inf`.
- **spring-118** và **spring-121** gọi bucket mặc định của Micrometer là "tuyến tính mịn". Sai: các bucket dày ở giá trị nhỏ và thưa dần, không cách đều.
- **spring-154** viết bucket mặc định "nhảy 1s, 2s, 4s" quanh 200 ms. Sai với bộ bucket ở trên.
- **spring-169** viết "Không có annotation @DefaultValue trên @ConfigurationProperties". Sai: `org.springframework.boot.context.properties.bind.DefaultValue` có thật, dùng cho constructor binding (kể cả record). Reviewer đã biên dịch và chạy thử.

## Việc cần làm
1. Đọc từng id: `node scripts/qtool.js show js/data/q-spring-data.js spring-118 spring-121 spring-151 spring-154 spring-157 spring-169`. KHÔNG đọc cả file.
2. Sửa **đúng** các câu và đoạn sai ở trên cho khớp sự thật. Nếu đoạn đó dùng con số để suy luận (số series, độ chính xác percentile…), sửa luôn con số và lời giải thích phụ thuộc vào nó.
3. Nếu không chắc chi tiết nào, kiểm trên tài liệu chính thức (docs.micrometer.io, docs.spring.io) hoặc chạy thử, chứ đừng đoán. Không kiểm được thì viết ở mức nguyên lý.
4. Không viết lại phần đúng, không đổi id, không xoá mục. Số object trước và sau phải bằng nhau.

## Luật
- Chỉ sửa `js/data/q-spring-data.js`, chỉ các id trên; ghi bằng `node scripts/qtool.js apply`.
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4584-fix-q-spring-micrometer-buckets.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: bảng `id | câu sai | đã sửa thành`, mỗi id một dòng.

## Notes

## Notes (Claude, 2026-12-25)

T4584 (Claude writer + reviewer đối kháng): sửa 6 câu spring trong `js/data/q-spring-data.js`, ghi bằng `qtool apply`. Số object trước/sau: 381/381 (HEAD cũng 381). Không đổi id, không xoá mục; chỉ field `a` thay đổi.

Kiểm chứng bằng JDK 17, chạy thật:
- Thư viện: micrometer-core 1.17.2, micrometer-registry-prometheus 1.17.2 (prometheus-metrics 1.7.0), `Binder` và `PropertiesMeterFilter` của Spring Boot 4.1.2.
- Đọc bằng javap: `Histogram.Builder.DEFAULT_CLASSIC_UPPER_BOUNDS` của client_java 1.7.0, `@Target` của `@ConstructorBinding`.
- Tài liệu đã đối chiếu: Spring Boot 3.0, 3.5, 4.0, 4.1, 4.2 (Optional, `@DefaultValue`, `@ConstructorBinding`), Boot 2.0 Migration Guide, trang feature flags của Prometheus.

Số đo:
- Timer không bật histogram: chỉ có `_count`, `_sum`, `_max`.
- Bật histogram với dải mặc định 1ms–30s: 68 bucket + `+Inf` = 69 series. Quanh 200ms là 179/201/224/246ms, quanh 500ms là 447/537ms, quanh 2s là 1790/2147/2505ms. Không có mốc 0.2s, 0.5s, 2s.
- Dải 5ms–2s: 40 bucket + Inf. Thêm SLO 200ms và 500ms: 43 series.
- Chỉ `slo` 7 mốc: 8 series. Histogram + 7 mốc SLO: 76 series.
- Viết `percentiles-histogram=true` không có key: lỗi `BindException`, nguyên nhân `ConverterNotFoundException` (String → `Map<String, Boolean>`).
- Bucket mặc định của client_java 1.7.0: 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10.

| id | câu sai | đã sửa thành |
|---|---|---|
| spring-118 | "Mặc định Micrometer bucket mịn tuyến tính (0.005s, 0.01s...)"; YAML `percentiles-histogram: true`; bước 2 Exemplar `percentiles-histogram=true`; bước 4 cờ `exemplar_storage` (reviewer) | Timer mặc định không có bucket. Bật histogram thì có 68 bucket + `+Inf` lấy từ `PercentileHistogramBuckets` (dải 1ms–30s), dày ở giá trị nhỏ rồi thưa dần (cách ~22ms quanh 200ms, ~89ms quanh 500ms, ~358ms quanh 2s), không có mốc 500ms hay 2s. YAML chỉ còn `slo`, nên histogram gồm đúng các mốc SLO + Inf. Bật thêm `percentiles-histogram` thì các mốc SLO được cộng vào 68 bucket; viết `percentiles-histogram: true` thì lỗi bind. Bước 2 đổi thành `percentiles-histogram.all=true`. Reviewer: bước 4 đổi thành cờ thật `--enable-feature=exemplar-storage` |
| spring-121 | "Mặc định bucket của Micrometer tuyến tính mịn"; YAML `percentiles-histogram: true`; (reviewer) "không xuất bucket cho tới khi bật histogram" bỏ sót trường hợp SLO; tên metric `http_server_requests_bucket` | Không có bucket cho tới khi bật histogram hoặc khai báo SLO. Bật histogram thì có 68 bucket + Inf, không cách đều, không có mốc 500ms hay 2s. YAML chỉ còn `slo` 7 mốc + Inf. Bật thêm `percentiles-histogram.http.server.requests` thì 7 mốc này được cộng vào 68 bucket. `percentiles-histogram` là map nên viết `: true` sẽ lỗi bind. Reviewer: thêm "hoặc khai báo SLO"; sửa tên metric thành `http_server_requests_seconds_bucket` |
| spring-151 | "bucket mặc định Micrometer [0.005 … 10], p99 ~200ms thì 0.1–0.25 quá thô"; `Timer.builder(...).distributionStatisticConfig(...)` là API không có; PromQL dùng `http_server_requests_duration_seconds_*`; "Prometheus tính SLI chính xác"; (reviewer) "publishPercentiles: xuất pre-computed quantile (ít chính xác hơn histogram)" | Dãy 0.005…10 là bucket mặc định của client_java 1.x. Micrometer chỉ xuất bucket khi bật histogram hoặc khai báo SLO; khi bật thì có 68 bucket + Inf, quanh 200ms là 179/201/224/246ms. Vấn đề thật: 69 series `_bucket` cho mỗi tổ hợp tag, và không có mốc 0.5s nên rule `le="0.5"` rỗng. Cách sửa: `serviceLevelObjectives(Duration.ofMillis(500))` hoặc `management.metrics.distribution.slo.http.server.requests=500ms`; muốn bớt series thì thu hẹp dải (5ms–2s còn 40 bucket). PromQL đổi thành `http_server_requests_seconds_bucket`/`_count`. Bullet SLI thêm điều kiện phải có mốc 0.5s. Reviewer: quantile được tính sẵn ở từng instance, Timer không bật histogram thì xuất summary có nhãn `quantile` và không cộng gộp được giữa các pod; Timer đã bật histogram thì Micrometer 1.17 không xuất quantile |
| spring-154 | "p99 ~ 200ms mà bucket nhảy 1s, 2s, 4s... Luôn đặt expected range"; Trả lời mẫu "thiếu minimumExpectedValue khiến bucket thô"; Ví dụ đời thực đặt min=1ms, max=30s (chính là mặc định); (reviewer) `publishPercentiles` "xuất summary quantile (_sum, _count, _quantile)", "( ít dùng với Prometheus)" | Dải mặc định 1ms–30s cho 68 bucket + Inf; quanh 200ms cách ~22ms nên không thô. Cái giá là 69 series cho mỗi tổ hợp tag, nhân với 50 service. Cách sửa: thu hẹp dải (5ms–2s còn 40 bucket) và thêm SLO, vì 300ms và 500ms đều không phải mốc mặc định. Trả lời mẫu và Ví dụ đời thực sửa theo (dải 5ms–2s). Comment ở Timer builder ghi rõ 1ms/30s là dải mặc định. Reviewer: không có hậu tố `_quantile`, summary xuất nhãn `quantile="0.99"` cùng `_count`/`_sum`; bật histogram thì Micrometer 1.17 chỉ xuất bucket (đo thật) |
| spring-157 | "Mặc định bucket Timer: 0.005 … 10; bucket thô 0.1→0.25→0.5"; code `MeterFilter.builder().configureMeterFilter(...)` là API không có; "publishPercentiles xuất _quantile" | Timer mặc định chỉ có `_count`/`_sum`/`_max`; dãy 0.005…10 là của client_java 1.x. Giải thích 68 bucket + Inf và các mốc quanh 200ms, 500ms. Thay code bằng `MeterFilter#configure(Meter.Id, DistributionStatisticConfig)` thật: dải 5ms–2s + SLO 200ms/500ms cho 43 series `_bucket` (reviewer biên dịch và scrape lại, ra đúng 43, có `le="0.2"` và `le="0.5"`). Thêm property tương đương cho Boot 3.x/4.x (reviewer chạy lại trên Boot 4.1.2, ra 43). Ghi rõ `histogram_quantile` nội suy tuyến tính bên trong bucket, và percentile xuất ra nhãn `quantile="0.99"` |
| spring-169 | "Không có annotation @DefaultValue trên @ConfigurationProperties; dùng Optional…"; `@ConstructorBinding` đặt trên type của record (annotation của Boot 3+ chỉ có target CONSTRUCTOR và ANNOTATION_TYPE); bảng ghi "default value ít linh hoạt"; (reviewer) "Optional (null hay Optional rỗng) khác nhau giữa các phiên bản" quá mơ hồ; "Spring Boot dùng RelaxedDataBinder" | `@DefaultValue` (gói `org.springframework.boot.context.properties.bind`) đặt lên tham số constructor hoặc record component; chuỗi được convert sang kiểu đích. `@DefaultValue` để trống trên kiểu lồng nhau cho instance mặc định thay vì null. Setter-based thì gán ở field. Code: bỏ `@ConstructorBinding` khỏi type, thêm `@DefaultValue("10")` và `@DefaultValue("HikariCP")` (reviewer chạy Binder 4.1.2: maxPoolSize=10, pool=HikariCP; nested ra `Retry[attempts=3]`, không có annotation thì null). Bảng sửa theo. Reviewer: Optional ghi rõ Boot 3.x và 4.0 bind null, từ Boot 4.1 constructor binding nhận `Optional.empty()`; `RelaxedDataBinder` đổi thành `Binder` (từ Boot 2.0) |

Reviewer đã đối chiếu từng dòng bảng của writer với nội dung trong file: đều khớp.

Ngoài phạm vi T4584 (lỗi có sẵn trong cùng các id, đề xuất tách task sau):
- spring-151, 154, 157: `MeterFilter.builder()` và các method đi kèm (`denyTagKey`, `denyTagValues`, `maxTagValues`, `commonTag`, `denyTag`, `denyMeter`, `renameTag` 2 tham số) không có trong Micrometer 1.17.2.
- spring-154: `sample.stop(exemplar -> …)` không có (`Timer.Sample` chỉ có `stop(Timer)`); `WebMvcTagsProvider` đã bị bỏ từ Boot 3.
- spring-157: `ObservationConfig.builder().addContextProvider(...)` và `Context.of(...)` là API bịa.
- spring-151: property `management.prometheus.metrics.export.exemplars.enabled` không có trong metadata của Boot 4.1.2.
- spring-118, 121: `MeterFilter.denyNameStartsWith("jvm.", …)` nhiều tham số không biên dịch được (method chỉ nhận một String).
- spring-118: pitfall "commonTags ghi đè tag do code đặt" sai (đo thật: tag của code thắng); pitfall "`_total_total`" sai; counter tên `acme.order.created` bị xuất thành `acme_order_total` vì `_created` là hậu tố dành riêng; `always-sample` không phải property của Boot.
- spring-151, 154: "Spring MVC/Micrometer mặc định tag uri là path gốc" sai.

Follow-up: các lỗi ngoài phạm vi liệt kê ở trên (API Micrometer/Observation bịa, property không có, pitfall sai) đã mở task T4609.

