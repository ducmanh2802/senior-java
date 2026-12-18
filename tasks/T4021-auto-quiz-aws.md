# T4021 — 10 câu trắc nghiệm (aws) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3928

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `aws`; id `qz-aws-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-aws-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: SQS vs SNS vs EventBridge vs Kinesis, Lambda cold start với Java (SnapStart), RDS Multi-AZ vs read replica, S3 consistency và storage class, IAM role cho ECS/EKS, VPC endpoint, CloudWatch alarm. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-aws đã có.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- id đã thêm: qz-aws-144, 145, 146, 147, 148, 149, 150, 151, 152, 153 (10 câu trắc nghiệm aws, nối tiếp qz-aws-143).
- check-owned: OK cho js/data/quiz-ops.js; không lỗi validate nào thuộc file sở hữu.
- validate.js còn báo lỗi ở file KHÔNG sở hữu (q-concurrency-jvm.js trùng id jvm-118/119/120, lessons-jvm.js related id sai, labs-thread-test.js chưa khai báo manifest, related-index.js/search-index.js cũ, path.js) — lỗi đã có trước trong worktree chung, không phải do file sở hữu, không sửa theo quy tắc 3 AGENTS.md.
- node --check js/data/quiz-ops.js: OK; node scripts/build-light-index.js: OK; chỉ file sở hữu bị thay đổi.Reviewed-by: kilo (T4021R)
