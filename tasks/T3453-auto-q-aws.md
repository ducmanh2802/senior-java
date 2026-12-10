# T3453 — 3 câu hỏi Senior Java (aws) vào q-aws.js

Status: DONE
Agent: kilo
Owns: `js/data/q-aws.js`
After: T3431

Thêm **3 câu hỏi phỏng vấn mới** (topic: aws) vào `js/data/q-aws.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-aws.js`); đọc danh sách để **không trùng ý**.

Chủ đề: chạy Spring Boot trên ECS Fargate vs EKS vs Lambda: chi phí và vận hành cho team 6 người, DynamoDB thiết kế partition key cho bảng giao dịch tránh hot partition, multi-region active-passive cho hệ thống thanh toán: RPO/RTO và chi phí.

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
- Đã thêm 3 câu vào `js/data/q-aws.js` (id nối tiếp aws-129): `aws-130` (senior, lai nền tảng theo hình dạng tải cho team 6 người: API 24/7 trên ECS Fargate, webhook thưa trên Lambda, job 25-40 phút trên Fargate RunTask vì Lambda cứng 15 phút; tính điểm hoà vốn Lambda/Fargate và vì sao chưa chọn EKS), `aws-131` (senior, cứu bảng DynamoDB dùng partition key theo ngày gây hot partition khi đang chạy production: chẩn đoán trần ~1000 WCU của một partition key, bảng mới theo accountId, ghi song song + hàng đợi cứu, backfill nền, đối chiếu, cutover đọc dần, giữ đường lui), `aws-132` (lead, mổ xẻ diễn tập failover active-passive đo thật 47 phút so với RTO giấy 10 phút: đổi RPO giây thành số giao dịch bị đe doạ, phụ thuộc vùng phụ chưa tồn tại như secret/KMS/ảnh/DNS TTL, kiểm chứng phụ thuộc liên tục mỗi phút, các mức pilot light/warm/hot kèm chi phí).
- Ba góc trên được cố ý chọn khác các câu đã có về cùng chủ đề (aws-084/085/086, aws-121/122...) vốn đã viết phân tích nền tảng tổng quát, thiết kế khoá từ đầu và quy trình failover chuẩn.
- Kiểm tra: `node --check js/data/q-aws.js` đạt; `node scripts/qtool.js list` cho thấy aws-130/131/132 với follow=3, tổng topic aws là 132 câu. `node scripts/validate.js` không báo lỗi nào thuộc q-aws.js, nhưng chưa in OK vì lỗi cú pháp có sẵn ở file của agent khác `js/data/q-osnet.js:2031` (thiếu dấu phẩy sau trường `a` trước `follow:`, khiến `build-light-index.js` không chạy được và index-light bị báo cũ), cộng lỗi ở `lessons-osnet.js`/`path.js` cùng nguyên nhân. Theo luật sở hữu file không tự sửa các file đó.
- Việc còn lại cho integrator: sau khi agent sở hữu sửa `q-osnet.js`, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` để sinh lại `js/data/index-light.js` và xác nhận OK toàn cục.
Reviewed-by: kilo (T3453R)
