# T4643 — Sửa PromQL sai và cấu trúc trong spring-151, spring-154, spring-157 (Micrometer + Prometheus)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-spring-data.js`

## Bối cảnh
Reviewer của T4609 (commit f917844e) đã sửa API Micrometer bịa trong các id này. Họ ghi lại các lỗi PromQL và cấu trúc dưới đây, ngoài phạm vi T4609 nên chưa sửa. Integrator kiểm lại và thấy thêm điểm 2.

1. **spring-154, mục SLO:**
   - {{histogram_quantile(0.95, sum(rate(...)[30d]))}} không phải PromQL hợp lệ: không gắn range selector lên kết quả của hàm (muốn vậy phải dùng subquery {{[30d:5m]}}), và thiếu {{by (le)}}.
   - Câu SLO "p95 < 300ms trong 99.9% request" trộn quantile với tỉ lệ.
   - Chọn một cách nhất quán: SLI dạng tỉ lệ, ví dụ {{sum(increase(..._bucket{le="0.3"}[30d])) / sum(increase(..._count[30d]))}} ≥ 0.999, hoặc SLO dạng quantile. Mốc 0.3 phải là một bucket (khai báo SLO 300ms cho Timer).
2. **spring-154, bước Query:** {{histogram_quantile(0.99, sum(rate(http_server_requests_seconds_bucket[5m])))}} thiếu {{by (le)}}.
   - sum bỏ mất nhãn le, nên histogram_quantile không trả kết quả.
   - Sửa thành {{histogram_quantile(0.99, sum by (le) (rate(http_server_requests_seconds_bucket[5m])))}}.
   - Rà mọi histogram_quantile khác trong 3 id.
3. **spring-157, Ví dụ đời thực:** {{topk(10, count by (__name__, job))}} và điều kiện CI {{count by (__name__) < 50000}} thiếu vector selector.
   - Sửa thành biểu thức hợp lệ, ví dụ {{topk(10, count by (__name__, job) ({__name__=~".+"}))}}.
   - Viết lại điều kiện CI cho đúng nghĩa "fail khi một metric vượt 50 000 series", đếm trên Prometheus hoặc trên output của {{/actuator/prometheus}}.
4. **spring-151, khối recording rule:**
   - Fence {{~~~promql}} không nằm trong danh sách AGENTS.md mục 5. Đổi sang {{~~~yaml}}, nội dung là rule file Prometheus hợp lệ ({{groups}} → {{rules}} → {{record}}/{{expr}}, {{alert}}/{{expr}}/{{for}}/{{labels}}/{{annotations}}).
   - Alert ghi "Multiwindow, Multi-Burn-Rate" nhưng chỉ có một cửa sổ 5m với ngưỡng 2x. Viết đúng multiwindow theo SRE Workbook (SLO 99.9%, 30 ngày): page khi burn rate > 14.4 trên cả 1h và 5m; ticket khi > 6 trên 6h và 30m. Nếu không dùng multiwindow thì bỏ nhãn đó.
   - Burn rate = error ratio / (1 − SLO).
5. **spring-151, cấu trúc:** '### Cơ chế chi tiết' và '### Mẹo' đang nằm sau dòng '> Senior tip:'. Dời Senior tip xuống cuối câu trả lời. Task này cho phép đổi chỗ, không xoá mục.

## Việc cần làm
1. Đọc bằng `node scripts/qtool.js show js/data/q-spring-data.js spring-151 spring-154 spring-157`. KHÔNG đọc cả file.
2. Kiểm PromQL thật:
   - Tải bản Prometheus cho Windows (zip trên GitHub releases, có `promtool.exe`) vào thư mục tạm riêng.
   - Ghi các biểu thức hoặc rule vào file tạm rồi chạy `promtool check rules <file>`. Biểu thức lẻ thì bọc vào một rule.
   - Dán vào Notes dòng output OK.
3. Sửa đúng 5 điểm trên. Giữ các phần T4609 đã sửa (MeterFilter, exemplar, hậu tố _created, max-uri-tags). Trả lời mẫu vẫn 150–220 từ.

## Luật
- Chỉ sửa `js/data/q-spring-data.js`, chỉ 3 id trên, ghi bằng `node scripts/qtool.js apply`. Số object trước và sau phải bằng nhau.
- Không backtick, không `${` trong template literal (PromQL có `{` `}` thì viết bình thường; nếu cần `${` phải viết `\${`); tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/qtool.js check js/data/q-spring-data.js spring-151 spring-154 spring-157`; `node scripts/validate.js` → `OK — không có lỗi.` (lỗi ở file người khác thì ghi lại); `node scripts/check-owned.js tasks/T4643-fix-q-spring-promql-151-154-157.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa | kiểm chứng (promtool/javap)`.

## Notes

- Writer sửa 3 id spring-151, spring-154, spring-157 trong `js/data/q-spring-data.js` bằng `node scripts/qtool.js apply`, gồm 2 patch với tổng 11 fix. Reviewer đối kháng sửa thêm 2 lỗi ở spring-157 (1 patch). Số object trước và sau đều là 381. `qtool added HEAD` chỉ liệt kê 3 id này.
- Kiểm PromQL bằng promtool 3.17.0, lấy từ bản zip Windows trên GitHub releases. Reviewer đã tự đối chiếu: sha256 `855e5b8faef5b332da9ee49dd18cb14eaa8e215cdccf0a7e54c3f24cec39f3d9` khớp `sha256sums.txt` chính thức.
- Reviewer không dùng file của writer. Khối YAML và mọi biểu thức PromQL (inline và `~~~text`) được trích thẳng từ file rồi chạy lại. File kiểm nằm ở `C:/Users/Windows/AppData/Local/Temp/claude/858555b61d7ac783/a5e994f2-c246-4aed-9187-616f77a202f2/scratchpad/claude-tasks/T4643/review/` (`extract.js`, `spring-151.rules.yml`, `exprs.rules.yml`, `mytest.yml`, `fix.qt`).
- **Lệch so với đề (nội dung theo nguồn):** đề ghi "ticket khi burn rate > 6 trên 6h và 30m". SRE Workbook (Table 5-8 và cấu hình alert mẫu của Approach 6) lại xếp cặp burn rate 6 trên 6h/30m là **page**. Ticket trong workbook là burn rate 3 trên 24h/2h và burn rate 1 trên 3 ngày/6h. Nội dung viết theo workbook; reviewer đã đối chiếu trang sre.google/workbook/alerting-on-slos.
- Biểu thức PromQL có nhãn `{...}` được đặt trong khối `~~~text`, vì validate.js báo lỗi khi inline `{{…}}` chứa `{` hoặc `}`.

| id | lỗi | đã sửa | kiểm chứng (promtool/javap) |
|---|---|---|---|
| spring-151 | Khối `~~~promql` dùng fence không có trong AGENTS.md mục 5, và không phải rule file (viết dạng `job:... = ...`). Alert ghi "Multiwindow, Multi-Burn-Rate" nhưng chỉ có 1 cửa sổ 5m với ngưỡng 2x. Senior tip nằm giữa bài, hai mục "Cơ chế chi tiết" và "Mẹo" nằm sau tip. Tiêu đề là "Sự cố production" thay vì Ví dụ đời thực. `{{> 500000}}` bị cụt | Thay bằng `~~~yaml` là rule file hợp lệ: 7 recording rule tính burn rate = error ratio / (1 - 0.999) cho các cửa sổ 5m, 30m, 1h, 2h, 6h, 1d, 3d. Alert page: 14.4 trên cả 1h và 5m, hoặc 6 trên cả 6h và 30m, kèm `for: 2m`. Alert ticket: 3 trên cả 1d và 2h, hoặc 1 trên cả 3d và 6h. Thêm bullet về burn rate, vì sao cần 2 cửa sổ (cửa sổ ngắn = 1/12 cửa sổ dài) và phân loại page/ticket. Dời 2 mục lên ngay sau MeterFilter, nên Senior tip giờ nằm cuối. Đổi tiêu đề thành "Ví dụ đời thực: …". Viết đủ `{{prometheus_tsdb_head_series > 500000}}`. Trả lời mẫu dài 207 từ | Bản gốc: `cannot unmarshal !!str job:sli... into rulefmt.RuleGroups`. Bản mới: `promtool check rules` → `SUCCESS: 9 rules found`. Reviewer viết test riêng, `promtool test rules` → `SUCCESS`, với 1000 req/phút: (1) 2% request chậm thì burn rate 5m = 20. (2) Lỗi dừng ở phút 60 thì burn rate 5m = 0 ở phút 64; burn rate 1h = 16.61 ở phút 70; burn rate 30m = 6.21 ở phút 80 và 5.52 ở phút 81. Alert page bắn ở phút 10 và phút 80, tắt ở phút 81, khớp câu "tắt trước phút 85". (3) 0.4% request chậm trong 25 giờ: chỉ ticket bắn |
| spring-154 | Câu SLO "p95 < 300ms trong 99.9% request" trộn quantile với tỉ lệ. `histogram_quantile(0.95, sum(rate(...)[30d]))` sai cú pháp và thiếu `by (le)`. Ngưỡng burn rate là > 2x. Bước 5 (Query) thiếu `by (le)` | Viết lại thành SLO tỉ lệ: 99.9% request < 300ms trong 30 ngày, kèm giải thích vì sao câu cũ sai và dạng quantile theo cửa sổ. Mốc 0.3 khai báo bằng `management.metrics.distribution.slo.http.server.requests=300ms` hoặc `serviceLevelObjectives`. SLI 30 ngày: `sum(increase(..._bucket{le="0.3"}[30d])) / sum(increase(..._count[30d]))` ≥ 0.999. Ngưỡng burn rate lấy theo workbook. Quantile cho dashboard viết đúng cú pháp, kèm ví dụ subquery `[30d:5m]`. Bước 5 dùng `sum by (le)` | Bản gốc: `parse error: ranges only allowed for vector selectors`. Reviewer chạy lại và ra đúng thông báo trích trong bài. 9 biểu thức hợp lệ trích từ 3 id (inline và `~~~text`): `SUCCESS: 9 rules found`. Test: thiếu `by (le)` thì kết quả rỗng; có `by (le)` thì ra 0.1; SLI = 0.999. Reviewer biên dịch và chạy lại Micrometer 1.17.2 bằng JDK 17: Timer chỉ khai báo SLO 300ms vẫn xuất bucket `le="0.3"`; histogram mặc định có 69 giá trị le (68 cộng `+Inf`) và không có 0.3, nhảy từ 0.268435456 lên 0.357913941. Metadata của `spring-boot-micrometer-metrics-4.1.2.jar` có `management.metrics.distribution.slo` |
| spring-157 | `topk(10, count by (__name__, job))` và điều kiện CI `count by (__name__) < 50000` thiếu vector selector. Mục Pitfall có đoạn `count by (__name__)` bị cụt. Tên `http_server_requests_seconds` không tồn tại dưới dạng `__name__`. Reviewer thấy thêm 2 lỗi: câu "count cần một vector selector làm đầu vào" sai về kỹ thuật, vì count nhận bất kỳ instant vector nào; "chiếm 95% series" mâu thuẫn với phép tính 50k × 8 × 3 = 1.2 triệu trên tổng 1.2 triệu | Đặt query `topk(10, count by (__name__, job) ({__name__=~".+"}))` trong `~~~text`, ghi rõ tên thật `_count`/`_sum`/`_max`, thêm API `/api/v1/status/tsdb`. CI gate: chạy `count by (__name__) ({job="order-service"}) > 50000` trên Prometheus staging, hoặc chạy script curl + awk đếm series trên `/actuator/prometheus` (exit 1 khi vượt ngưỡng). Mục Pitfall trỏ về Ví dụ đời thực. Reviewer sửa thành "cần một instant vector làm đầu vào, ở đây là một vector selector" và "chiếm hơn 99% series (1.2 triệu trên tổng khoảng 1.202 triệu)" | Bản gốc: `parse error: unexpected ")" in aggregation` (topk) và `parse error: unexpected <op:<> in aggregation` (điều kiện CI). Bản mới: cả 2 query nằm trong `SUCCESS: 9 rules found` |

- Reviewer kiểm tra chung:
  - Senior tip nằm cuối cả 3 id. Trả lời mẫu dài 207, 186 và 169 từ.
  - Không có backtick, `${` hay ký tự CJK.
  - `App.md` (browser-shim) render đủ khối code: spring-151 có 5, spring-154 có 8, spring-157 có 6. Không sót `~~~` hay `{{` ngoài khối code.
  - Giữ nguyên các phần T4609 đã sửa: MeterFilter, exemplar, hậu tố _created, max-uri-tags.
- Gate:
  - `node --check js/data/q-spring-data.js` → OK.
  - `node scripts/qtool.js check js/data/q-spring-data.js spring-151 spring-154 spring-157` → `check: OK for q-spring-data.js`.
  - `node scripts/validate.js` → `OK — không có lỗi.` Còn cảnh báo `related-index.js` và `search-index.js` đã cũ; đây là file của integrator.
  - `node scripts/check-owned.js tasks/T4643-fix-q-spring-promql-151-154-157.md` → `check-owned: OK (js/data/q-spring-data.js)`.

