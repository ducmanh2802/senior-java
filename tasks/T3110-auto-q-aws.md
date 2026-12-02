# T3110 — 3 câu hỏi Senior Java (aws) vào q-aws.js

Status: DONE
Agent: kilo
Owns: `js/data/q-aws.js`
After: T3021

Thêm **3 câu hỏi phỏng vấn mới** (topic: aws) vào `js/data/q-aws.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-aws.js`); đọc danh sách để **không trùng ý**.

Chủ đề: thiết kế VPC cho hệ thống ngân hàng (subnet private, NAT, VPC endpoint cho S3/Secrets Manager), RDS PostgreSQL Multi-AZ vs read replica vs Aurora — failover mất bao lâu và ứng dụng Java cần làm gì (DNS TTL, Hikari), chi phí: tìm và cắt 30% hoá đơn AWS.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 3 câu (id nối tiếp aws-116): aws-117 (senior, VPC zero-egress cho ngân hàng: bỏ NAT/IGW, chỉ VPC Endpoint + PrivateLink + Direct Connect/Transit Gateway + Route 53 Resolver hybrid DNS), aws-118 (senior, Aurora reader endpoint round-robin theo KẾT NỐI chứ không theo query → HikariCP giữ kết nối gây lệch tải reader; AWS Advanced JDBC Wrapper read/write splitting + đọc-sau-ghi về writer), aws-119 (lead, quản lý danh mục cam kết Savings Plans/RI: coverage vs utilization, bẫy expiry cliff, laddering).

Chọn góc CHƯA có so với các vòng trước (aws-087/096/105/111 đã có VPC; aws-019/049/075/088/097/106/112 đã có failover; aws-014/045/055/073/079/089/098/101/107/113 đã có cost): zero-egress + hybrid DNS, reader-endpoint load imbalance, và FinOps commitment portfolio.

Kiểm tra: `node --check js/data/q-aws.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` — aws 119 câu, KHÔNG có lỗi thuộc q-aws.js. Validate còn 2 lỗi ở `js/data/q-concurrency-jvm.js` (concurrency-109.refs url, concurrency-110.a inline {{...}} lồng ngoặc) — file này do task khác sở hữu (đang M trong working tree), KHÔNG sửa theo luật 3 AGENTS.md. Không commit.
Reviewed-by: kilo (T3110R)
