# T4609 — Sửa API Micrometer/Observation bịa và pitfall sai trong spring-118, 121, 151, 154, 157

Status: TODO
Agent: claude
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
