# T2739 — 2 bài học (aws) vào lessons-aws.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-aws.js`
After: T2670

Thêm **2 bài học mới** (track `aws`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) SQS: visibility timeout, DLQ, idempotent consumer — bài tập mô phỏng hàng đợi có visibility timeout bằng Java thuần; (2) S3 presigned URL và multipart upload — bài tập mô phỏng ghép part và kiểm tra ETag.

> Vòng 3 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Thêm lesson-aws-013 (order 13): SQS cross-account + KMS CMK SSE-SQS. Queue policy cho phép account khác gửi (chỉ sqs:SendMessage), KMS CMK cần người gửi kms:GenerateDataKey và người nhận kms:Decrypt, visibility timeout > p99 + ChangeMessageVisibility, DLQ + maxReceiveCount, redrive, idempotent consumer (business id + processed_events). Bài tập mô phỏng SQS queue với visibility timeout, nhận/xoá/xử lý idempotent, redrive DLQ bằng Java thuần. related: aws-007, aws-008.
- Thêm lesson-aws-014 (order 14): S3 presigned URL multipart upload. Ký URL cho Create/UploadPart/Complete/Abort, client điều khiển luồng, ETag multipart = MD5-của-các-MD5 + "-N", resume bằng ListParts, lifecycle AbortIncompleteMultipartUpload. Bài tập mô phỏng client theo dõi phần đã upload, liệt kê phần thiếu, tính ETag cuối bằng Java thuần. related: aws-005, aws-014, aws-016.
- Ghi chú: lesson-aws-014 có góc nhấn khác lesson-aws-012 (012 tập trung ETag + conditional write If-None-Match, bài tập server-side; 014 tập trung presigned URL + client resume/ListParts, bài tập client-side).
- Kiểm tra: `node --check js/data/lessons-aws.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → OK — không có lỗi.; `node scripts/test-lessons.js lesson-aws-013` → 13/13 pass; `node scripts/test-lessons.js lesson-aws-014` → 12/12 pass (reference pass 100%, starter biên dịch được và không pass hết).
Reviewed-by: kilo (T2739R)
