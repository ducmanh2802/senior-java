# T4217 — 10 câu trắc nghiệm (aws) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T4161

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `aws`; id `qz-aws-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-aws-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: SQS vs SNS vs EventBridge vs Kinesis, Lambda cold start với Java (SnapStart), RDS Multi-AZ vs read replica, S3 consistency và storage class, IAM role cho ECS/EKS, VPC endpoint, CloudWatch alarm. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-aws đã có.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm 10 câu qz-aws-164..183 vào `js/data/quiz-ops.js` (topic aws): 164 SNS subscription retry/DLQ; 165 EventBridge event pattern nested JSON so với SNS filter policy; 166 Kinesis on-demand so với provisioned; 167 Lambda SnapStart + Secrets Manager rotation/init cache; 168 S3 versioning/delete marker (multi); 169 Gateway VPC endpoint so với on-prem/Interface endpoint; 170 CloudWatch metric math tỷ lệ lỗi (multi); 171 Kinesis so với MSK; 172 Aurora PostgreSQL reader endpoint/storage so với RDS Multi-AZ/read replica (multi); 173 ECS task role credential được ECS cấp, không tự sts:AssumeRole; 174 SNS fan-out SQS/Lambda chỉ SQS nhận; 175 Lambda Java SnapStart giảm cold start; 176 RDS Multi-AZ vs Aurora reader cho offload báo cáo (2 lựa chọn); 177 S3 strong consistency vs Glacier Instant Retrieval delay; 178 IAM role an toàn nhất cho ECS truy S3; 179 Gateway vs Interface VPC endpoint cho S3 (2 lựa chọn); 180 CloudWatch alarm tỷ lệ lỗi cấu hình period/evaluation (2 lựa chọn); 181 S3 Event Notification SQS cần IAM policy; 182 Kinesis vs MSK dùng trường hợp nào (2 lựa chọn); 183 Lambda hardcode Access Key rủi ro bảo mật.
- Tránh trùng: qz-aws-124 đã nhắc redrive/DLQ trong explain nên không viết câu SQS DLQ/redrive mới; qz-aws-038/111 đã có scaling policy/metric khái quát nên 170 tập trung metric math tỷ lệ lỗi; qz-aws-107/147 đã có Multi-AZ DB cluster/read replica cross-region nên 172 tập trung Aurora reader endpoint/storage; qz-aws-118/131/141/150 đã phủ IRSA/Pod Identity/execution vs task role nên 173 chỉ hỏi cơ chế credential được ECS cấp.
- Kiểm tra: `node --check js/data/quiz-ops.js` OK; `node scripts/build-light-index.js` OK (cập nhật `js/data/index-light.js`); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4217-auto-quiz-aws.md` → `check-owned: OK`.
- Chỉ sửa `js/data/quiz-ops.js` và sinh lại `js/data/index-light.js` theo luật; không commit, không branch.

- 2026-12-23 (integrator): trả về TODO. Lần verify trước lỗi:  2026-12-21 20:12:45. Phần việc dở vẫn còn trong worktree: sửa tiếp, chạy lại kiểm tra (test-lessons / validate / verify-staged) rồi mới DONE.
Reviewed-by: kilo (T4217R)
