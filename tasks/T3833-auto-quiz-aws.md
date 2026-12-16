# T3833 — 10 câu trắc nghiệm (aws) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3783

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `aws`; id `qz-aws-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-aws-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: SQS vs SNS vs EventBridge vs Kinesis, Lambda cold start với Java (SnapStart), RDS Multi-AZ vs read replica, S3 consistency và storage class, IAM role cho ECS/EKS, VPC endpoint, CloudWatch alarm. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-aws đã có.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Thêm 10 câu `qz-aws-134` … `qz-aws-143` vào cuối `js/data/quiz-ops.js` (topic `aws`); số lớn nhất trước đó là 133. Chỉ thêm, không sửa mục cũ. 2 câu multi (135, 139), còn lại 8 câu đơn đáp án rải ở các vị trí 0/1/2/3.
- Các ý được giao (SQS/SNS/EventBridge/Kinesis, SnapStart, RDS Multi-AZ/read replica, S3 consistency/storage class, IAM ECS/EKS, VPC endpoint, CloudWatch alarm) đã có rất nhiều câu ở các vòng trước (133 câu `qz-aws`), nên chọn góc sâu/chưa có: SQS Lambda partial batch failure (`ReportBatchItemFailures`); SNS raw message delivery so với envelope; EventBridge pattern toán tử `numeric` và quy tắc AND giữa trường/OR trong mảng; Firehose khác Data Streams khi đổ log xuống S3; SnapStart với connection đóng băng ở khởi tạo và hook `afterRestore`; RDS Proxy pinning với SET/bảng tạm và vai trò trong failover Multi-AZ; phí xoá sớm S3 tính theo thời gian nằm trong từng storage class; EKS Pod Identity association sai namespace; Interface VPC endpoint thiếu ENI theo AZ; `TreatMissingData` của CloudWatch alarm. Không viết câu về các chủ đề đã bão hoà ghi trong task.
- Kiểm tra: `node --check js/data/quiz-ops.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3833-auto-quiz-aws.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3833R)
