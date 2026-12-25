# T4683 — Rà soát chất lượng 4 câu hỏi trong q-aws.js (chủ đề aws)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-aws.js`
Audit-ids: aws-171 aws-172 aws-173 aws-174

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 4 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-aws.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4683-audit-q-aws-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 4 câu aws-171..174 trong js/data/q-aws.js. Writer sửa bằng `qtool apply` (`@@ fix`), sau đó reviewer đối kháng kiểm tra lại và sửa thêm 1 chỗ. Số object trước/sau: 174/174. Các số liệu đều đã đối chiếu với tài liệu AWS chính thức:
- DynamoDB global tables, trang MREC/MRSC: LWW áp dụng cho cả item; với MREC, condition được kiểm tra trên bản local; MRSC cần đúng 3 vùng (3 replica hoặc 2 replica + witness), có ReplicatedWriteConflictException, không hỗ trợ TTL/LSI/transaction, GA ngày 30/6/2025; trang best practice ghi rõ conflict không được lưu vào CloudWatch/CloudTrail.
- App Runner: ngừng nhận khách hàng mới, khuyến nghị chuyển sang ECS Express Mode (ra mắt 21/11/2025, không tính phí thêm, dùng chung ALB khi cùng cấu hình mạng); MaxConcurrency mặc định 100; request tối đa 120 giây; managed runtime Java chỉ có corretto8/corretto11.
- Global Accelerator: với endpoint là ALB thì dùng health check của target group; ALB được coi là khỏe khi mọi target group còn ít nhất một target khỏe.
- Route 53: alias trỏ tới ELB có TTL 60 giây.
- CloudFront: origin failover chỉ áp dụng cho GET/HEAD/OPTIONS.

Hai đoạn Java (aws-171, aws-173) biên dịch được bằng JDK 17 với stub có cùng chữ ký AWS SDK v2. Trả lời mẫu (đếm thật): 207 / 212 / 200 / 202 từ.

| id | lỗi | đã sửa |
|---|---|---|
| aws-171 | Bịa ra việc DynamoDB Global Tables có "custom conflict resolution" (thực tế MREC chỉ có last-writer-wins trên cả item). Idempotency key = transactionId + region: mỗi vùng ra một key nên giao dịch bị xử lý 2 lần. Không nói rằng với MREC, condition chỉ được kiểm tra trên bản sao local. Ví dụ "custom merge cộng delta" không làm được với Global Tables. "RTO 15 giây chỉ nhờ DNS propagation" không thực tế. Thiếu MRSC. Lẫn từ tiếng Anh (dramatically, justify, "primary one region at a time"). Tóm tắt ghi "degraded mode khi conflict", mâu thuẫn với bước 6. Trả lời mẫu chỉ có 135 từ. | Ghi rõ LWW áp dụng cho cả item, không cắm được logic merge, và conflict không được ghi vào CloudWatch hay CloudTrail. Tránh conflict bằng vùng chủ (home Region) + bút toán append-only, hoặc dùng MRSC (GA 6/2025, đúng 3 vùng, ReplicatedWriteConflictException, không có transaction/TTL). Idempotency key = transactionId (không ghép region), kiểm tra ở vùng chủ. Sửa theo đó: code Java, bảng so sánh, Lỗi hay gặp (alarm ReplicationLatency + job đối soát), Ví dụ đời thực (RTO dưới 1 phút). Reviewer sửa Tóm tắt thành "degraded mode khi một vùng hỏng". Viết lại Trả lời mẫu: 207 từ. |
| aws-172 | Bỏ sót việc App Runner không nhận khách hàng mới từ 30/4/2026 (AWS khuyến nghị ECS Express Mode), vẫn khuyên dùng làm mặc định. "Scale theo CPU/memory" sai: thực tế scale theo số request đồng thời (max concurrency mặc định 100). Bảng ghi thời gian request "không giới hạn": thực tế tối đa 120 giây. "Giá tương đương Fargate" sai: 0.064 so với khoảng 0.04 USD/vCPU-giờ (us-east-1). "Kết nối GitHub tự build" không dùng được cho Spring Boot 3/4, vì managed runtime Java chỉ có Corretto 8/11. Lambda "mỗi lần gọi tạo môi trường mới" sai. Lẫn từ: contrôle, behind. Trả lời mẫu cần viết lại cho đúng (163 từ). | Thêm trạng thái mới của App Runner và mục ECS Express Mode (aws ecs create-express-gateway-service; tự tạo service Fargate, ALB HTTPS, auto scaling; không tính phí thêm) vào Tóm tắt, Cơ chế, bảng (thêm dòng "Nhận khách hàng mới"), Khi nào chọn, Ví dụ đời thực (chuyển dần bằng Route 53 weighted routing) và Senior tip. Sửa các chỗ: scale theo request đồng thời, 120 giây, giá, managed runtime, ALB idle timeout 60 giây, cold start Lambda chỉ xảy ra khi tạo môi trường mới. Viết lại Trả lời mẫu: 212 từ. |
| aws-173 | Sai ở 6 chỗ (Tóm tắt, bảng trade-off, Lỗi hay gặp, Ví dụ, Trả lời mẫu, Senior tip): cho rằng transaction ACID chỉ chạy trong một bảng và nhiều bảng thì mất transaction. Thực tế TransactWriteItems ghi tối đa 100 item trên nhiều bảng, cùng account và Region. Bảng khóa dùng partition key là hằng số (CUSTOMER/ORDER…): gây hot partition và lệch với code. GSI3 pk = status mà không cảnh báo cardinality thấp. Pitfall "GSI overload… ghi chậm" dùng sai khái niệm. | Sửa mọi chỗ nói về transaction (tốn 2x WCU, tối đa 100 item / 4 MB; với global table chỉ ACID trong vùng ghi). Bảng khóa đổi thành adjacency list khớp với code, kèm cảnh báo hot partition (1.000 WCU/3.000 RCU mỗi partition). Ghi chú GSI1/GSI2 gộp được thành inverted index. Thêm cảnh báo cho GSI3: GSI bị throttle thì bảng gốc cũng bị throttle; xử lý bằng shard PENDING#0..9 hoặc sparse GSI. Đổi pitfall thành "projection ALL". Ví dụ đời thực bỏ hàm ý "phải single-table mới có transaction". Viết lại Trả lời mẫu: 200 từ. |
| aws-174 | Câu hỏi yêu cầu so sánh latency/geoproximity routing nhưng đáp án không trả lời. Nói Global Accelerator "cấu hình health check /actuator/health, interval 10 giây" là sai với endpoint ALB: GA bỏ qua cấu hình health check của chính nó và dùng health check của target group. "Failover dưới 30 giây" quá lạc quan. Lý do CloudFront không failover được nói mơ hồ: thực tế origin failover chỉ áp dụng cho GET/HEAD/OPTIONS. "TTL mặc định 300 giây" chưa đúng: alias tới ALB dùng TTL 60 giây và không chỉnh được. "Cần bật exposure.include=health" thừa, vì health đã được expose mặc định. Lỗi chữ: "IP bất đổi", "Ứ dụng", heading "Cơ chế từng ba phương án". | Thêm phần latency/geoproximity (đo latency theo thời gian, bias -99..99, health check hoặc Evaluate target health, vẫn chịu TTL) vào Tóm tắt, Cơ chế, bảng, Khi nào chọn. Ghi rõ GA dựa vào health check của target group: ALB khỏe khi mọi target group còn ít nhất một target khỏe; ví dụ 10 giây × 3 ≈ 30 giây, nên "dưới 30 giây" đổi thành "khoảng 30 giây" ở mọi chỗ. Thêm: origin group của CloudFront chỉ failover GET/HEAD/OPTIONS; Route 53 health check mặc định 30 giây (10 giây là tùy chọn), ngưỡng 3; record thường đặt TTL 300 giây, alias tới ALB 60 giây; health đã được expose mặc định, DataSourceHealthIndicator tự kiểm tra kết nối DB. Sửa lỗi chữ và heading. Viết lại Trả lời mẫu: 202 từ (bản cũ 167 từ, thiếu các ý trên). |

Gate: node --check js/data/q-aws.js OK; node scripts/build-light-index.js; node scripts/qtool.js check js/data/q-aws.js aws-171 aws-172 aws-173 aws-174 → check: OK; node scripts/validate.js → OK — không có lỗi.; node scripts/check-owned.js tasks/T4683-audit-q-aws-1.md → check-owned: OK.

Lưu ý cho integrator: phần sửa aws-171/aws-172 của writer đã bị gộp vào commit tự động 8f7082f6 (gắn nhãn T4672). Diff còn lại so với HEAD chỉ gồm aws-171 (1 chỗ reviewer sửa), aws-173 và aws-174.

