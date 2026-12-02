# T3112 — 10 câu trắc nghiệm (aws) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3085

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `aws`; id `qz-aws-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-aws-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: SQS vs SNS vs EventBridge vs Kinesis, Lambda cold start với Java (SnapStart), RDS Multi-AZ vs read replica, S3 consistency và storage class, IAM role cho ECS/EKS, VPC endpoint, CloudWatch alarm. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-aws đã có.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 10 câu mới: qz-aws-104 → qz-aws-113 (3 câu multi: 105, 108, 111; đáp án rải đều vị trí 0/1/2/3).
- Các câu 094–103 đã có sẵn (thuộc T2999) nên KHÔNG sửa; chọn góc sâu/tình huống khác chưa có:
  - 104 SQS visibility timeout + idempotent (at-least-once, double delivery)
  - 105 Kinesis shard throughput + enhanced fan-out (multi)
  - 106 SnapStart "đóng băng" giá trị sinh ở init (UUID trùng) + beforeCheckpoint
  - 107 Multi-AZ DB cluster (standby đọc được) vs Multi-AZ cổ điển vs read replica
  - 108 S3 strong consistency per-object, last-writer-wins, không transaction (multi)
  - 109 ECS task role vs execution role
  - 110 VPC Gateway endpoint (S3) vs Interface endpoint (SQS)
  - 111 CloudWatch treatMissingData / datapoints-to-alarm / metric math / composite (multi, Chọn 3)
  - 112 SQS retention/không replay vs Kinesis replay tới 365 ngày
  - 113 EventBridge archive + DLQ để replay
- Nghiệm thu: node --check OK; build-light-index OK; validate.js → "OK — không có lỗi." (cảnh báo path.js là có sẵn, không liên quan). Không commit.
Reviewed-by: kilo (T3112R)
