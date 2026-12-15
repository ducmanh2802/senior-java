# T3802 — Rà soát chất lượng 10 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-061 microservices-062 microservices-063 microservices-064 microservices-065 microservices-066 microservices-067 microservices-068 microservices-069 microservices-070

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-microservices.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3802-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-061 | Câu mô tả chuỗi cascading lặp ý khó hiểu; backlog/deadline/starvation/p99 lần đầu chưa giải thích; Trả lời mẫu 143 từ (<150) | Viết lại câu chuỗi cascading thành một câu mạch lạc; thêm chú thích backlog, deadline, starvation, p99; bổ sung câu về ngưỡng cảnh báo theo queue age và shed rate (Trả lời mẫu đạt 170 từ) |
| microservices-062 | SIGTERM, grace period, cache warm-up lần đầu chưa giải thích; Trả lời mẫu 139 từ (<150) | Thêm chú thích cho ba thuật ngữ; bổ sung câu cấm gắn dependency từ xa vào liveness khi review cấu hình (Trả lời mẫu đạt 164 từ) |
| microservices-063 | guardrail, baseline, cohort, expand-contract lần đầu chưa giải thích; Trả lời mẫu 145 từ (<150) | Thêm chú thích cho bốn thuật ngữ; bổ sung câu giữ bước dừng thủ công cho thay đổi chạm dữ liệu/doanh thu (Trả lời mẫu đạt 173 từ) |
| microservices-064 | BFF chưa có giải thích; Trả lời mẫu 141 từ (<150) | Thêm mục BFF vào Thuật ngữ; bổ sung câu đo thử trên một namespace trước khi mở rộng mesh (Trả lời mẫu đạt 169 từ) |
| microservices-065 | Code mẫu inject ObservationRegistry nhưng không dùng; OTLP chưa giải thích | Bỏ field/parameter ObservationRegistry thừa trong code mẫu; chú thích OTLP là giao thức truyền telemetry của OpenTelemetry (Trả lời mẫu 165 từ đã đạt chuẩn, giữ nguyên) |
| microservices-066 | Senior tip nhầm "ConfigMap mã hóa base64" (base64 thuộc về Kubernetes Secret và chỉ là encode, không phải mã hóa); 12-factor và GitOps chưa giải thích | Sửa Senior tip thành Kubernetes Secret chỉ được encode base64; thêm chú thích triết lý 12-factor và GitOps |
| microservices-067 | Annotation @Pact thiếu thuộc tính provider (bắt buộc); CI chưa giải thích; Trả lời mẫu 149 từ (<150) | Thêm provider = "catalog" vào @Pact; thêm mục CI vào Thuật ngữ; bổ sung câu lưu pact theo commit của consumer (Trả lời mẫu đạt 172 từ) |
| microservices-068 | Ví dụ tương thích sai: nói BACKWARD cấm xóa field không default (xóa field thực chất tương thích ngược; lỗi nằm ở thêm field không default cho BACKWARD và xóa field khi schema cũ không có default cho FORWARD); "serializer/ deserializer" hở dấu cách; "deploy/ nâng cấp" thừa dấu cách; producer/consumer/topic chưa giải thích | Sửa ví dụ tương thích cho đúng BACKWARD/FORWARD; sửa hai chỗ hở dấu cách; thêm mục Producer/Consumer/Topic (Kafka) vào Thuật ngữ |
| microservices-069 | coupling và capability lần đầu xuất hiện chưa giải thích | Thêm chú thích (liên kết chặt khó thấy) cho coupling và (một tính năng nghiệp vụ nhỏ) cho capability; nội dung còn lại đạt chuẩn, Trả lời mẫu 179 từ giữ nguyên |
| microservices-070 | Lỗi chính tả "điện từ"; sơ đồ seq thiếu response trả cho Support; code reserve quota trước khi kiểm tra cache nên cache hit vẫn tốn quota; chargeback/circuit breaker chưa giải thích đủ | Sửa thành "điện tử"; thêm mũi tên AI Gateway --> Support trong seq; đổi thứ tự code thành kiểm tra cache trước rồi mới reserve quota; bổ sung chú thích chargeback và circuit breaker |
Reviewed-by: kilo (T3802R)
