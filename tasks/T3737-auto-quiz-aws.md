# T3737 — 10 câu trắc nghiệm (aws) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3474

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `aws`; id `qz-aws-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-aws-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: SQS vs SNS vs EventBridge vs Kinesis, Lambda cold start với Java (SnapStart), RDS Multi-AZ vs read replica, S3 consistency và storage class, IAM role cho ECS/EKS, VPC endpoint, CloudWatch alarm. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-aws đã có.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 10 câu `qz-aws-124` … `qz-aws-133` vào `js/data/quiz-ops.js` (id nối tiếp số lớn nhất 123 của topic aws trong mọi file quiz; đếm aws trong file: 115 → 125, không mất mục nào). Phân bổ: 3 mid / 5 senior / 2 lead; 3 câu `multi: true` (124, 130, 131); đáp án đơn rải 0/1/2/3.
- Vòng 9 đã bão hoà ở mức định nghĩa cơ bản (đã có qz-aws-009…123), nên chọn góc **sâu hơn/chưa có** trong từng chủ đề được giao, không lặp đề: (124) SNS→SQS fan-out độc lập từng queue — message chưa nhận hết retention tự xóa vs đường DLQ/redrive; (125) EventBridge Pipes nối SQS→Step Functions có filter/enrichment, phân biệt với EventBridge rule và Lambda event source mapping; (126) giới hạn kích thước record Kinesis 1 MB / PutRecords 500 record & 5 MB và mẫu claim-check đưa blob lên S3; (127) chẩn đoán SnapStart bằng cách tách Init Duration khỏi Duration trong log REPORT (nút thắt ở handler/DB, không phải init); (128) read replica analytics bị hủy `canceling statement due to conflict with recovery` trên hot standby PostgreSQL, cách xử lý bằng `max_standby_streaming_delay`/`max_standby_archive_delay`, kèm điểm Multi-AZ standby không đọc được; (129) object upload thẳng DEEP_ARCHIVE phải `RestoreObject` (12–48 giờ) mới đọc được; (130) ghi có điều kiện `If-Match`/ETag (CAS) chống lost-update khi đọc-sửa-ghi cùng key S3, phân biệt nhất quán mạnh với transaction; (131) credential chain mặc định của SDK rơi xuống instance profile của host EC2 / node role của EKS khi workload thiếu task role hay IRSA/Pod Identity; (132) endpoint policy của Gateway VPC Endpoint hẹp hơn IAM khiến bucket thứ hai bị `AccessDenied` dù IAM cho phép; (133) alarm anomaly detection `ANOMALY_DETECTION_BAND` cho lưu lượng có tính mùa vụ thay ngưỡng tĩnh.
- Nghiệm thu: `node --check js/data/quiz-ops.js` OK; đã chạy `node scripts/build-light-index.js`; `node scripts/check-owned.js tasks/T3737-auto-quiz-aws.md` in `check-owned: OK`. `node scripts/validate.js` còn 1 lỗi duy nhất ở `js/data/q-aws.js` (dòng 9644, câu aws-135 có ký tự lạ) — đây là file không thuộc task này, đang có thay đổi chưa commit của agent khác trong cùng worktree; không có lỗi nào thuộc `quiz-ops.js` hay các id qz-aws-124…133 mới thêm, nên không tự sửa file ngoài phạm vi sở hữu.
Reviewed-by: kilo (T3737R)
