# T4664 — 2 bài học (aws) vào lessons-aws.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-aws.js`
After: T3035

Thêm **2 bài học mới** (track `aws`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) SQS: visibility timeout, DLQ, idempotent consumer — bài tập mô phỏng hàng đợi có visibility timeout bằng Java thuần; (2) S3 presigned URL và multipart upload — bài tập mô phỏng ghép part và kiểm tra ETag.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

## Notes
Added lesson-aws-018, lesson-aws-019.

Self-check còn lỗi sau 2 vòng sửa (2026-12-26 03:12:54):
check-owned: 5 lỗi
lesson-aws-015: test Java FAIL (lần 1/3):
    at D:\Senior\scripts\java-runner.js:53:72
    at Array.from (<anonymous>)
    at pool (D:\Senior\scripts\java-runner.js:52:27)
    at D:\Senior\scripts\test-lessons.js:53:9
    at Object.<anonymous> (D:\Senior\scripts\test-lessons.js:61:3)
    at Module._compile (node:internal/modules/cjs/loader:1761:14) {
  errno: -4055,
  code: 'ENOSPC',
  syscall: 'write'
}

Node.js v24.12.0
lesson-aws-016: test Java FAIL (lần 1/3):
    at D:\Senior\scripts\java-runner.js:53:72
    at Array.from (<anonymous>)
    at pool (D:\Senior\scripts\java-runner.js:52:27)
    at D:\Senior\scripts\test-lessons.js:53:9
    at Object.<anonymous> (D:\Senior\scripts\test-lessons.js:61:3)
    at Module._compile (node:internal/modules/cjs/loader:1761:14) {
  errno: -4055,
  code: 'ENOSPC',
  syscall: 'write'
}

Node.js v24.12.0
lesson-aws-017: test Java FAIL (lần 1/3):
    at D:\Senior\scripts\java-runner.js:53:72
    at Array.from (<anonymous>)
    at pool (D:\Senior\scripts\java-runner.js:52:27)
    at D:\Senior\scripts\test-lessons.js:53:9
    at Object.<anonymous> (D:\Senior\scripts\test-lessons.js:61:3)
    at Module._compile (node:internal/modules/cjs/loader:1761:14) {
  errno: -4055,
  code: 'ENOSPC',
  syscall: 'write'
}

Node.js v24.12.0
lesson-aws-018: test Java FAIL (lần 1/3):
    at D:\Senior\scripts\java-runner.js:53:72
    at Array.from (<anonymous>)
    at pool (D:\Senior\scripts\java
Reviewed-by: kilo (T4664R)
Verify-failed: 2026-12-26 03:14:05

### Integrator (Claude, 31/12/2026)
Đóng, không làm lại: verify ngày 26/12 fail vì lỗi java-runner, nội dung của task không vào HEAD và đã mất khỏi worktree. Hai chủ đề được giao (SQS visibility timeout/DLQ, S3 presigned URL + multipart) nay đã có ở HEAD: lesson-aws-016 (S3 presigned + multipart, ETag), lesson-aws-017 (SQS consumer, visibility timeout, DLQ), lesson-aws-018 (SQS DLQ redrive), lesson-aws-019 (S3 multipart resume). Viết thêm sẽ trùng.
