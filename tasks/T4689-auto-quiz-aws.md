# T4689 — 10 câu trắc nghiệm (aws) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T4604

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `aws`; id `qz-aws-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-aws-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: SQS vs SNS vs EventBridge vs Kinesis, Lambda cold start với Java (SnapStart), RDS Multi-AZ vs read replica, S3 consistency và storage class, IAM role cho ECS/EKS, VPC endpoint, CloudWatch alarm. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-aws đã có.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

Đã thêm 10 câu trắc nghiệm topic aws vào js/data/quiz-ops.js, id qz-aws-194..qz-aws-203 (nối tiếp max qz-aws-193):
- qz-aws-194 (senior): Kinesis Data Streams vs SQS/SNS/EventBridge cho clickstream (replay + nhiều consumer group).
- qz-aws-195 (mid, multi): Lambda SnapStart (2 phát biểu đúng: snapshot sau init, restore <1s; tạo lại trạng thái duy nhất sau restore qua afterRestore).
- qz-aws-196 (senior): RDS read replica async + replica lag; đọc-your-writes phải về primary.
- qz-aws-197 (mid): S3 overwrite/xóa là eventual consistency (chỉ PUT object mới strong read-after-write).
- qz-aws-198 (mid, multi): S3 storage class (Intelligent-Tiering, One Zone-IA).
- qz-aws-199 (senior): EKS IRSA qua OIDC + service account annotation, granular hơn instance profile.
- qz-aws-200 (senior): VPC endpoint Gateway (S3, miễn phí) + Interface/PrivateLink (SQS), tránh NAT Gateway.
- qz-aws-201 (mid): CloudWatch alarm INSUFFICIENT_DATA khi thiếu metric, treatMissingData.
- qz-aws-202 (senior, multi): Composite alarm AND + anomaly detection.
- qz-aws-203 (mid): SQS FIFO MessageGroupId + MessageDeduplicationId (thứ tự + chặn trùng 5 phút).

3 câu multi (≈1/4), đáp án rải đều vị trí, explain giải thích đúng + tại sao các đáp án sai, Tiế Việt có dấu, không backtick/${.

Xác minh: node --check js/data/quiz-ops.js OK; node scripts/check-owned.js tasks/T4689-auto-quiz-aws.md → check-owned: OK; validate.js không báo lỗi quiz-ops/aws.

Ghi chú về validate toàn repo: build-light-index.js và validate.js không đạt OK do lessons-design.js (file của task T4679-auto-lessons-design, KHÔNG phải task này, luật AGENTS.md mục 3 cấm sửa file người khác) có lỗi cú pháp cũ (missing ) after argument list) chưa được sửa → lesson-design không đăng ký, index-light.js cũ, path.js báo thiếu lesson-design. Lỗi này tồn tại trước khi tôi vào task và nằm ngoài quyền sở hữu của tôi, nên không thể làm validate toàn repo in OK mà không vi phạm luật 3. File tôi sở hữu (quiz-ops.js) đã sạch.
Reviewed-by: kilo (T4689R)
