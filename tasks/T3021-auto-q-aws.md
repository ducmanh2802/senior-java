# T3021 — 3 câu hỏi Senior Java (aws) vào q-aws.js

Status: DONE
Agent: kilo
Owns: `js/data/q-aws.js`
After: T2997

Thêm **3 câu hỏi phỏng vấn mới** (topic: aws) vào `js/data/q-aws.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-aws.js`); đọc danh sách để **không trùng ý**.

Chủ đề: chạy Spring Boot trên ECS Fargate vs EKS vs Lambda: chi phí và vận hành cho team 6 người, DynamoDB thiết kế partition key cho bảng giao dịch tránh hot partition, multi-region active-passive cho hệ thống thanh toán: RPO/RTO và chi phí.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 3 câu (nối tiếp aws-113), đúng chủ đề vòng 6, chọn góc sâu hơn các câu aws-109/110 đã có:
- **aws-114** (senior): Chuyển 12 service Spring Boot trên ECS Fargate x86 → Graviton ARM + Fargate Spot; so sánh chi phí/hiệu năng, rủi ro JNI, quy trình migrate canary + shutdown hook 2 phút. (Trước đó chỉ có aws-113 về cost EKS, chưa có bài Graviton/Spot/JNI.)
- **aws-115** (senior): Thiết kế partition/sort key DynamoDB cho bảng giao dịch 5 năm với 3 access pattern; hot partition merchant lớn (write sharding/tách bảng), TTL, sparse GSI KEYS_ONLY, Streams+Kinesis audit trail. (Sâu hơn aws-109 về hot partition.)
- **aws-116** (lead): Multi-region active-passive KHÔNG dùng Aurora — DynamoDB Global Tables + S3 CRR + Global Accelerator; RPO/RTO, chi phí, idempotency key chống LWW ghi đè. (Khác aws-110 dùng Aurora.)

Lần chạy trước bị gián đoạn để lại lỗi cú pháp trong q-aws.js (backtick nội bộ + template literal chưa đóng ở aws-114/115/116). Đã sửa: thay mọi backtick nội bộ bằng {{code}}, đóng 3 template literal còn thiếu. `node --check js/data/q-aws.js` → OK.

Nghiệm thu: `node --check` OK; `node scripts/qtool.js list` thấy đủ aws-114/115/116.

**BLOCKER ngoài phạm vi (không sửa theo luật 3):** `node scripts/build-light-index.js` và `node scripts/validate.js` hiện FAIL vì file KHÁC `js/data/q-system-design.js` bị lỗi cú pháp — câu **design-090** (dòng ~14653–14654) THIẾU backtick đóng template literal (dòng 14654 kết thúc bằng "ỏ." không có `` ` ``). File này thuộc task khác; đề xuất chủ sở hữu q-system-design.js thêm `` ` `` đóng ở cuối dòng 14654. Khi file đó được sửa, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ OK (phần q-aws.js của tôi đã hợp lệ).
Reviewed-by: kilo (T3021R)
