# T4609 — Sửa API Micrometer/Observation bịa và pitfall sai trong spring-118, 121, 151, 154, 157

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-spring-data.js`

## Bối cảnh
Reviewer của T4584 (commit 023fb510) đã chạy thật Micrometer 1.17.2 và Spring Boot 4.1.2 bằng JDK 17, javap từng class. Kết quả: trong cùng các id còn những lỗi dưới đây (ngoài phạm vi T4584 nên chưa sửa). AGENTS.md mục 6: "Không bịa API".

1. **spring-151, 154, 157:** `MeterFilter.builder()` và các method đi kèm (`denyTagKey`, `denyTagValues`, `maxTagValues`, `commonTag`, `denyTag`, `denyMeter`, `renameTag` 2 tham số) không có trong Micrometer 1.17.2.
   - javap chỉ thấy các static factory: `ignoreTags`, `replaceTagValues`, `renameTag(prefix, from, to)`, `maximumAllowableTags`, `deny(Predicate)`, `denyNameStartsWith(String)`, `commonTags`, `accept`/`deny`, `maxExpected`/`minExpected`.
   - spring-151 còn ghi "(Boot 3.2+)" cho `maxTagValues`.
   - spring-151: bước sửa sự cố "Reload Prometheus config … series giảm" không khớp với cách làm bằng MeterFilter, vì filter chạy ở phía app.
2. **spring-154:**
   - `sample.stop(exemplar -> …)` không có. `Timer.Sample` chỉ có `stop(Timer)`.
   - `WebMvcTagsProvider` đã bị bỏ từ Boot 3, thay bằng `ObservationConvention` (ví dụ `DefaultServerRequestObservationConvention`).
3. **spring-157:** `ObservationConfig.builder().addContextProvider(...)` và `Context.of(...)` là API bịa.
4. **spring-151:** property `management.prometheus.metrics.export.exemplars.enabled` không có trong metadata của Boot 4.1.2.
5. **spring-118, 121:** `MeterFilter.denyNameStartsWith("jvm.", "system.", …)` không biên dịch được, vì method chỉ nhận một `String`.
6. **spring-118** (đo trên Micrometer 1.17.2):
   - Pitfall "commonTags ghi đè tag do code đặt" sai: tag do code đặt thắng.
   - Pitfall "acme.order.created_total_total" sai: Micrometer không thêm `_total` hai lần.
   - Counter tên `acme.order.created` bị xuất thành `acme_order_total`, vì `_created` là hậu tố dành riêng của OpenMetrics.
   - `always-sample` không phải property của Boot. Head sampling không giữ riêng được trace lỗi hoặc chậm; muốn vậy cần tail sampling ở collector (ví dụ OpenTelemetry Collector `tail_sampling`).
7. **spring-151, 154:** "Spring MVC/Micrometer mặc định tag uri là path gốc" sai. Mặc định là route template (`/orders/{id}`). Bùng nổ cardinality xảy ra khi không khớp được template, ví dụ request 404 hoặc filter tự ghi URI.

## Việc cần làm
1. Đọc từng id bằng `node scripts/qtool.js show js/data/q-spring-data.js <id>`. KHÔNG đọc cả file.
2. Sửa đúng các lỗi trên bằng API thật của Micrometer 1.13+ / Spring Boot 3.x–4.x. Kiểm từng chữ ký method bằng javap hoặc mã nguồn: tải jar từ Maven Central vào thư mục tạm, dùng `"/c/Program Files/Java/jdk-17/bin/javap"`.
3. Mỗi khối code đã sửa phải biên dịch được (dùng stub cho phần ngoài Micrometer nếu cần). Code ≤ 30 dòng, có comment.
4. Giữ phần đúng (bucket, SLO, `@DefaultValue` đã sửa ở T4584). Không đổi cấu trúc câu trả lời. Trả lời mẫu vẫn 150–220 từ.

## Luật
- Chỉ sửa `js/data/q-spring-data.js`, chỉ trong 5 id trên; ghi bằng `node scripts/qtool.js apply`. Đếm số object trước và sau (phải bằng nhau).
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/qtool.js check js/data/q-spring-data.js spring-118 spring-121 spring-151 spring-154 spring-157`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4609-fix-q-spring-micrometer-fake-api.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: bảng `id | câu sai | đã sửa thành`, mỗi chỗ sửa một dòng.

## Notes

| id | câu sai | đã sửa thành |
|---|---|---|
| spring-118 | Code dùng MeterFilter.and(...)/builder() và denyNameStartsWith("jvm.", …) nhiều tham số | Mỗi filter là một bean @Order: ignoreTags, maximumAllowableTags(prefix, key, max, deny()), MeterFilter.deny(predicate) cho nhiều tiền tố, commonTags(Tags.of(...)); biên dịch với Micrometer 1.17.2 và Boot 4.1.2, test CI chạy pass |
| spring-118 | "commonTags ghi đè tag do code đặt" | Tag do code đặt thắng (Javadoc MeterFilter.commonTags; đo lại: region=us-west giữ nguyên) |
| spring-118 | "_total_total"; counter acme.order.created | Registry cắt hậu tố _total/_created/_bucket/_info rồi mới thêm _total: acme.order.created ra acme_order_total; nếu có thêm acme.order.created.total thì trùng tên acme_order, meter sau không lên scrape, chỉ có một dòng WARN; ví dụ trong bảng đổi thành acme.order.placed ra acme_order_placed_total |
| spring-118 | Property always-sample để giữ trace lỗi/chậm | Boot không có property này. Head sampling dùng probability (mặc định 0.1 ở Boot 3.5/4.1); giữ trace lỗi/chậm bằng tail_sampling (policy status_code, latency) ở OTel Collector |
| spring-118 | CI so sánh prometheus_tsdb_head_series lấy từ /actuator/prometheus | Đếm số series trong scrape của app; head_series là metric của chính Prometheus server; ngưỡng CI và PR check thống nhất 15% |
| spring-118 | Pitfall Timer ghi ms vào tên làm dashboard sai 1000 lần | Timer luôn xuất giây (acme_order_processing_ms_seconds); lệch đơn vị thật nằm ở DistributionSummary |
| spring-118 | Pitfall "đăng ký filter sớm bằng @AutoConfigureBefore(MetricsAutoConfiguration)" | Khai báo bean MeterFilter, Boot gắn vào registry ngay lúc tạo MeterRegistry; thêm muộn bằng registry.config() thì meter cũ giữ tag cấm, Micrometer 1.17 in WARN thật |
| spring-118 | "Histogram không bật → không có exemplar" | Exemplar chỉ còn một cái trên dòng _count (đo 1.17.2), không chọn được trace theo bucket chậm |
| spring-118 | Tip "compile-time", "giữ vĩnh viễn"; trả lời mẫu "tăng sampling cho lỗi" | "ngay trong app", "suốt thời gian retention"; tail sampling ở OTel Collector |
| spring-118 | (reviewer) "exemplar … chỉ xuất hiện khi scrape bằng định dạng OpenMetrics" | OpenMetrics hoặc protobuf, định dạng text 0.0.4 không chở exemplar (đo: scrape protobuf của PrometheusMeterRegistry 1.17.2 có trace_id; endpoint Boot 4.1 có CONTENT_TYPE_PROTOBUF) |
| spring-121 | Chuỗi and()/denyNameStartsWith nhiều tiền tố; @AutoConfigureBefore | MeterFilter.deny(predicate), mỗi filter là một bean @Order; ghi rõ denyNameStartsWith chỉ nhận một tiền tố; cảnh báo việc thêm filter muộn |
| spring-121 | outcome "4 giá trị" (liệt kê 3); chỉ nói uri "đã là template" | outcome có 6 giá trị (SUCCESS, INFORMATIONAL, REDIRECTION, CLIENT_ERROR, SERVER_ERROR, UNKNOWN); request không khớp handler nào nhận uri NOT_FOUND/REDIRECTION/UNKNOWN (Spring 6.2/7.0); thêm các nguồn thật làm lọt full path (filter tự viết, convention tự viết, client gọi bằng URL nối chuỗi) |
| spring-121 | Không nhắc trần uri mặc định; điều tra bằng "log Prometheus" | management.metrics.web.server/client.max-uri-tags mặc định 100 (Boot 3.5/4.1), chạm trần in WARN "Reached the maximum number of 'uri' tags for 'http.server.requests'."; ví dụ đời thực sửa thành convention tự viết cộng việc nâng max-uri-tags; điều tra qua trang TSDB Status |
| spring-121 | "Prometheus tự thêm _total vào counter nếu có" | Tên thật: http_server_requests_seconds_count/_sum/_max (đã đo); _total chỉ dành cho counter |
| spring-121 | Trả lời mẫu "ba điều" nhưng liệt kê bốn; "vĩnh viễn"; exemplar "của request chậm" | "bốn điều"; "suốt thời gian retention (mặc định 15 ngày)"; exemplar chỉ lấy từ span đã sample, mỗi bucket tối đa một exemplar; head sampling không chọn riêng request lỗi/chậm |
| spring-151 | MeterFilter.builder(), denyTagKey, denyTagValues, maxTagValues "(Boot 3.2+)", renameTag 2 tham số, commonTag, regex "\d" | ignoreTags, replaceTagValues (regex hợp lệ, giữ UNKNOWN), renameTag(prefix, from, to), maximumAllowableTags(prefix, key, max, deny()), commonTags(Tags.of(...)), viết thành bean @Order |
| spring-151 | "maxTagValues: giá trị vượt limit gom vào other" | Vượt trần thì meter mới thành NOOP, không có chế độ gom vào "other" |
| spring-151 | Không nói việc đổi tên uri làm mất trần của Boot | Map chạy trước accept nên đổi tên sang http_route sẽ vượt trần 100: đo với 250 uri, có capRoutes thì lọt 200 meter, không đổi tên thì dừng ở 100 |
| spring-151 | Property management.prometheus.metrics.export.exemplars.enabled; "Prometheus 2.40+" | Property không tồn tại; Boot 3.3+/4.x tự tạo SpanContext khi có Tracer (Boot 3.2 dùng SpanContextSupplier); Boot 4.1 có management.tracing.exemplars.include; cần exemplar-storage và scrape OpenMetrics |
| spring-151 | uri mặc định là full request path; sự cố do "quên MeterFilter"; "Reload Prometheus config, series giảm 2.1M xuống 45k trong 5 phút" | uri mặc định là route template; nguyên nhân là convention tự viết cộng max-uri-tags nâng lên 100000; cầm máu bằng metric_relabel_configs drop rồi POST /-/reload (cần --web.enable-lifecycle) hoặc SIGHUP, không dùng labeldrop; head_series chỉ giảm sau head compaction (1–3 giờ) |
| spring-151 | Cơ chế: "common tags áp dụng cuối cùng" | Map của mọi filter chạy trước, rồi mới accept (ACCEPT/DENY quyết định, NEUTRAL thì hỏi tiếp), sau đó configure; commonTags chỉ thêm một filter vào cuối danh sách lúc gọi, tag do code đặt vẫn thắng |
| spring-151 | Mẹo businessFilter: builder()/denyMeter, !id.getTag("area").equals("heap") (NPE) | MeterFilter.deny với "heap".equals(...); replaceTagValues dùng toLowerCase(Locale.ROOT) |
| spring-151 | Trả lời mẫu 132 từ, "facet", maxTagValues | 192 từ; bean @Order; uri mặc định; cầm máu bằng relabel rồi chờ head compaction |
| spring-151 | (reviewer) Pitfall "Quên MeterFilter: deploy service mới → cardinality bùng ngay" | Thêm điều kiện: service tự gắn tag high-cardinality (userId, path thô) mà không có lớp chặn; uri mặc định của Boot đã là route template, có trần 100 giá trị |
| spring-154 | MeterFilter.builder()/denyMeter (NPE getTag) ở mục giải pháp và cấu hình đầy đủ | Các bean @Order: deny(predicate) với "heap".equals, ignoreTags, replaceTagValues("uri"), toUpperCase(Locale.ROOT), replaceTagValues(key, fn, giá trị giữ nguyên) cho error_code |
| spring-154 | normalizeUri thay số trước UUID, regex "\d" | Thay UUID trước (thay số trước cắt dở UUID bắt đầu bằng số), regex "/\\d+" (đã chạy thật) |
| spring-154 | sample.stop(exemplar -> …) | Timer.Sample chỉ có stop(Timer); registry tự lấy exemplar từ span đang trong scope (code Tracer + SpanInScope đã chạy thật), hoặc dùng Observation API với TracingAwareMeterObservationHandler |
| spring-154 | "Prometheus 2.47+, OpenTelemetry 1.19+, Micrometer 1.12+", "100 exemplar/bucket/scrape", "~1/100 observation" | Bỏ các số bịa: client 1.7.0 giữ tối đa 1 exemplar mỗi bucket, giữ ≥ 7 giây, hết hạn sau 70 giây, nghỉ 90ms giữa hai lần lấy mẫu; Prometheus max_exemplars mặc định 100000; thêm dòng scrape OpenMetrics thật |
| spring-154 | Customize uri bằng WebMvcTagsProvider | Deprecated từ Boot 3.0, xoá ở 3.2 (javap jar 3.0.13/3.1.12/3.2.0); thay bằng ServerRequestObservationConvention / DefaultServerRequestObservationConvention |
| spring-154 | "Micrometer mặc định tag uri là path gốc" (sự cố điển hình, pitfall, ví dụ đời thực) | Mặc định là route template; NOT_FOUND/REDIRECTION/UNKNOWN; path thô chỉ lọt khi code tự ghi; ví dụ đổi nguyên nhân thành convention tự viết cộng việc nâng max-uri-tags |
| spring-154 | "MeterFilter không @Order → metric đã được đăng ký"; "hot path không dùng Timer.sample()" | Map chạy theo thứ tự; ở bước accept, ACCEPT/DENY đầu tiên quyết định (acceptNameStartsWith đặt trước sẽ bỏ qua deny); record() cho một khối code, Sample khi start và stop nằm ở hai chỗ |
| spring-154 | Bảng Timer vs DistributionSummary: "Single vị trí", unit "_bytes, _total" | "Histogram bucket"; unit khai báo qua baseUnit (ví dụ _bytes) |
| spring-154 | Trả lời mẫu 144 từ kèm version bịa; "logstructured" | 186 từ; "structured log" |
| spring-154 | (reviewer) Ví dụ tên order_created_total | order_placed_total, kèm lưu ý: counter order.created bị xuất thành order_total (đo 1.17.2) |
| spring-154 | (reviewer) "exemplar chỉ có trong định dạng OpenMetrics" | OpenMetrics và protobuf (Prometheus chỉ xin protobuf khi bật native histogram); text 0.0.4 không chở exemplar |
| spring-157 | globalFilter dùng MeterFilter.builder()/denyMeter/denyTag | Bean @Order: deny(predicate), ignoreTags, replaceTagValues; ghi rõ không có builder()/denyMeter/denyTag (javap 1.17.2) |
| spring-157 | ObservationConfig.builder().addContextProvider(...), Context.of(...) | Không tồn tại; ObservationConfig chỉ có observationHandler/observationPredicate/observationFilter/observationConvention; exemplar đi qua SpanContext; code tự nối SpanContext cho PrometheusMeterRegistry (constructor 4 tham số) khi không dùng Boot, đã chạy thật với SimpleTracer |
| spring-157 | "Prometheus 2.40+ (experimental), 2.45+ (GA), OTel SDK 1.30+" | exemplar-storage vẫn là feature flag; scrape OpenMetrics; sampling mặc định 0.1; Boot 4.1 có management.tracing.exemplars.include |
| spring-157 | "MeterFilter chạy một lần khi registry khởi tạo" | Gắn vào registry lúc khởi động, chạy cho mỗi meter mới đăng ký |
| spring-157 | Unit mismatch: "Timer record 200ms với tên _seconds → Prometheus hiểu 200 giây" | Timer luôn đúng (0.2 giây); lỗi thật nằm ở DistributionSummary (đo: x_latency_seconds_sum 200.0) |
| spring-157 | Double counting "Observation API (Boot 3.1+)", denyMeter; Missing Exemplars "ObservationRegistry + ContextProvider" | Observation API có từ Boot 3.0; MeterFilter.deny/denyNameStartsWith; thêm micrometer-tracing để Boot tạo SpanContext, bật exemplar-storage, kiểm bằng Accept: application/openmetrics-text |
| spring-157 | Ví dụ đời thực "MeterFilter thêm tag user_id" | Do ServerRequestObservationConvention tự viết (MeterFilter chỉ thấy Meter.Id, không gắn được tag theo request) |
| spring-157 | Trả lời mẫu 132 từ; "logstructured" | 169 từ; "structured log" |
| spring-157 | (reviewer) Ví dụ business_order_created_total | business_order_placed_total, kèm lưu ý: counter business.order.created bị xuất thành business_order_total |

Kiểm chứng (reviewer, JDK 17): cả 14 khối java của 5 id đều biên dịch với Micrometer 1.17.2, micrometer-tracing 1.7.2, Prometheus client 1.7.0, Spring 7.0.10 và Boot 4.1.2; test CI của spring-118 pass. Đã chạy lại các số đo sau và đều khớp:
- 68 bucket + Inf; dải 5ms–2s còn 40 bucket; thêm SLO 200ms/500ms thì 43 dòng _bucket.
- Đổi tên uri thì lọt 200 meter, không đổi tên thì 100.
- Trần 5 cho outcome biến giá trị thứ 6 thành NOOP.
- Exemplar trên _count khi không bật histogram; span không được sample thì không có exemplar.
- Nội dung WARN, giá trị mặc định 7s/70s/90ms, max_exemplars 100000, policy tail_sampling.
- Mã nguồn Boot 3.5.16/4.1.2: trần uri dùng accept(), @Order(0); sampling mặc định 0.1.

Đối chiếu jar và tài liệu thật: WebMvcTagsProvider bị xoá ở Boot 3.2; exemplars.include chỉ có từ Boot 4.1 (không có ở 4.0.11). Trả lời mẫu cả 5 id nằm trong 150–220 từ. Số object 381 trước và sau.

