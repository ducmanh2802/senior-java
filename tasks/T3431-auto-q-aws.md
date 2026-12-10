# T3431 — 3 câu hỏi Senior Java (aws) vào q-aws.js

Status: DONE
Agent: kilo
Owns: `js/data/q-aws.js`
After: T3408

Thêm **3 câu hỏi phỏng vấn mới** (topic: aws) vào `js/data/q-aws.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-aws.js`); đọc danh sách để **không trùng ý**.

Chủ đề: thiết kế VPC cho hệ thống ngân hàng (subnet private, NAT, VPC endpoint cho S3/Secrets Manager), RDS PostgreSQL Multi-AZ vs read replica vs Aurora — failover mất bao lâu và ứng dụng Java cần làm gì (DNS TTL, Hikari), chi phí: tìm và cắt 30% hoá đơn AWS.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Thêm 3 câu hỏi aws (id aws-127, aws-128, aws-129, nối tiếp id lớn nhất aws-126):
- aws-127 (senior): Thiết kế VPC hệ thống ngân hàng — subnet public/private/data, NAT Gateway 1/AZ, VPC endpoint S3 (gateway) + Secrets Manager/KMS (interface, private DNS, endpoint policy), và cung cấp API cho đối tác qua AWS PrivateLink (NLB + VPC Endpoint Service). Góc chưa có: PrivateLink phía cung cấp kết hợp endpoint nội bộ.
- aws-128 (senior): Aurora PostgreSQL writer/reader — route ghi/đọc bằng AbstractRoutingDataSource, read-your-writes (session-based), alarm replica lag, xử lý sau failover (cluster endpoint, DNS TTL, HikariCP). Góc chưa có: read/write splitting tại ứng dụng thay vì chỉ cơ chế failover.
- aws-129 (lead): Chi phí theo unit cost (tiền trên mỗi 1.000 giao dịch / mỗi 1.000 request API) + showback, xếp hạng service đắt nhất, cắt 30% theo thứ tự (right-size p95, Graviton, Spot, VPC endpoint thay NAT, S3 lifecycle, Savings Plans sau right-size). Góc chưa có: chi phí theo đơn vị kinh doanh thay vì theo dòng dịch vụ tổng.
Tất cả câu có **Tóm tắt:**, thuật ngữ giải thích từ gốc, cơ chế từng bước, mã Java (≤ 30 dòng, không backtick, không `${`), lỗi hay gặp, ví dụ đời thực có số liệu, trả lời mẫu, > Senior tip:, follow 2–3 câu. Level: 2 senior, 1 lead.
validate.js → OK — không có lỗi.
Reviewed-by: kilo (T3431R)
