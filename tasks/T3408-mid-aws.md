# T3408 — 4 câu nền tảng mức mid (aws) vào q-aws.js, dễ hiểu cho người hổng nền tảng

Status: DONE
Agent: kilo
Owns: `js/data/q-aws.js`

## Vì sao
Ngân hàng câu hỏi có ~3.200 câu nhưng chỉ ~13% ở mức **mid** (mục tiêu AGENTS.md mục 6: ~25%); topic `aws` còn thấp hơn.
Người học (dev Java ~4 năm, hổng nền tảng) đọc câu senior/lead thấy "khó hiểu" vì thiếu bậc thang. Task này thêm bậc thang đó.

## Việc cần làm
Thêm **4 câu hỏi mới, `level: 'mid'`, topic `aws`** vào `js/data/q-aws.js`. Id nối tiếp id lớn nhất của topic
(`node scripts/qtool.js list js/data/q-aws.js`); đọc danh sách để **không trùng ý** với câu đã có (kể cả câu senior cùng chủ đề:
câu mid phải là phần NỀN để hiểu câu senior đó, và nhắc tên khái niệm senior đó ở cuối).

Gợi ý chủ đề (chọn 4, hoặc góc gần nhất chưa có): EC2 vs ECS/Fargate vs Lambda: chọn cái nào cho API Spring Boot của team 5 người; S3 cơ bản: bucket, object, presigned URL để client tải file; RDS vs tự cài PostgreSQL trên EC2; IAM role vs access key: vì sao không đặt access key trong application.yml.

Câu hỏi vẫn theo phong cách phỏng vấn thật ("Bạn giải thích … thế nào?", "Khi nào dùng … thay vì …?"), không hỏi định nghĩa suông.

## Cấu trúc đáp án `a` (3000–4500 ký tự)
1. `**Tóm tắt:**` 1–2 câu trả lời miệng được trong 30 giây.
2. `### Hiểu nhanh`: một hình ảnh đời thường (≤ 5 câu, ví dụ: index = mục lục sách) rồi **một câu nói rõ chỗ so sánh không còn đúng**.
3. `### Cơ chế từng bước`: giải thích như dạy người chưa biết; **mọi thuật ngữ phải được giải nghĩa ngay lần đầu xuất hiện**;
   có một sơ đồ `~~~flow` hoặc `~~~seq` (AGENTS.md mục 5, docs/DIAGRAMS.md).
4. Code Java/SQL ngắn (≤ 20 dòng) có comment cho dòng quan trọng.
5. `### Lỗi người mới hay mắc`: 2–3 lỗi cụ thể, mỗi lỗi: triệu chứng → vì sao → sửa.
6. `### Ví dụ đời thực` (có số liệu), `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng tự nhiên), kết bằng `> Senior tip:`
   nói cách nâng câu trả lời này lên mức senior (nhắc khái niệm/câu senior liên quan).
`follow`: 2–3 câu hỏi tiếp, câu cuối dẫn sang mức senior.

## Luật
- Đọc AGENTS.md trước (mục 4–6).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong template literal.
- **Kiến thức phải ĐÚNG** (Java 17/21, Spring Boot 3.x/4.x, PostgreSQL 15+, AWS hiện hành). Đơn giản hoá được, nhưng không được nói sai.

## Nghiệm thu
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi 4 id đã thêm.

## Notes
Đã thêm 4 câu mid aws vào js/data/q-aws.js, id nối tiếp từ aws-122: aws-123 (RDS quản lý vs PostgreSQL tự cài trên EC2), aws-124 (ACM + SSL/TLS, HTTPS vào ALB), aws-125 (CloudTrail + AWS Config kiểm toán), aws-126 (CloudFront CDN tăng tốc file tĩnh). Mỗi câu có section đúng AGENTS.md mục 6 (Tóm tắt, Hiểu nhanh, Cơ chế từng bước có sơ đồ flow/text, code Java ≤20 dòng, Lỗi người mới, Ví dụ đời thực, Trả lời mẫu, > Senior tip dẫn sang khái niệm senior), follow 2–3 câu, tags, refs. Không backtick, không `${` trong template literal.
node --check js/data/q-aws.js → OK. validate.js báo 0 lỗi cho q-aws.js / topic aws (awsCount 122→126).
Cảnh báo: build-light-index.js và validate.js không đạt "OK — không có lỗi" do lỗi cú pháp tại CURRENT FILE q-concurrency-jvm.js, q-microservices.js, q-system-design.js, q-sql.js (của agent khác, tôi không sở hữu theo AGENTS.md mục 3 nên không được sửa). index-light.js cũ do build-light-index bị chặn bởi q-concurrency-jvm.js lỗi.
Reviewed-by: kilo (T3408R)
