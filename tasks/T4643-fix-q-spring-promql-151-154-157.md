# T4643 — Sửa PromQL sai và cấu trúc trong spring-151, spring-154, spring-157 (Micrometer + Prometheus)

Status: TODO
Agent: claude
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
