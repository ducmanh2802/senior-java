# T3433 — 10 câu trắc nghiệm (aws) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3395

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `aws`; id `qz-aws-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-aws-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: SQS vs SNS vs EventBridge vs Kinesis, Lambda cold start với Java (SnapStart), RDS Multi-AZ vs read replica, S3 consistency và storage class, IAM role cho ECS/EKS, VPC endpoint, CloudWatch alarm. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-aws đã có.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu trắc nghiệm mới: qz-aws-114 đến qz-aws-123 (tiếp nối từ qz-aws-113).
- qz-aws-114: SQS FIFO MessageGroupId vs MessageDeduplicationId (multi: true)
- qz-aws-115: Lambda SnapStart Java - HikariCP & Random frozen in snapshot (CRaC hook)
- qz-aws-116: RDS Multi-AZ failover + HikariCP connection handling (multi: true)
- qz-aws-117: S3 Intelligent-Tiering tier transitions & access resets
- qz-aws-118: EKS IRSA trust policy condition & verification
- qz-aws-119: Gateway vs Interface VPC Endpoint comparison (multi: true)
- qz-aws-120: CloudWatch Alarm M-of-N evaluation logic
- qz-aws-121: S3 Multipart upload incomplete parts & Lifecycle AbortIncompleteMultipartUpload
- qz-aws-122: EventBridge Schema Registry & Archive/Replay use cases (multi: true)
- qz-aws-123: Kinesis hot shard from skewed partition key (power user)

Validation: OK — không có lỗi. build-light-index.js đã chạy thành công.Reviewed-by: kilo (T3433R)
