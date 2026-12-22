# T2821 — 2 bài học (aws) vào lessons-aws.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-aws.js`
After: T2739

Thêm **2 bài học mới** (track `aws`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) SQS: visibility timeout, DLQ, idempotent consumer — bài tập mô phỏng hàng đợi có visibility timeout bằng Java thuần; (2) S3 presigned URL và multipart upload — bài tập mô phỏng ghép part và kiểm tra ETag.

> Vòng 4 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 2 bài học (lesson-aws-015 SQS visibility timeout/DLQ/consumer idempotent, lesson-aws-016 S3 multipart upload/presigned URL/ETag/SHA-256) vào js/data/lessons-aws.js trước dòng `);` cuối file.
- lesson-aws-015 (order 15): body ~4200 ký tự, 1 bài tập LeaseQueue, 3 check, related aws-007/aws-028/aws-008.
- lesson-aws-016 (order 16): body ~5200 ký tự, 1 bài tập S3Session, 4 check, related aws-005/aws-008/aws-014.
- Sửa bugs trong lesson-aws-016: `baos.write(data)` → `baos.write(data, 0, data.length)` (tránh IOException); test gọi `complete(id, int)` → `complete(id, List.of(...))` (khớp signature List<PartETag>).
- node --check OK; Java reference tests pass 23/23 (LeaseQueue) và 18/18 (S3Session).
- validate.js báo lỗi chỉ ở lessons-api.js (cú pháp cũ, không liên quan) và index-light.js cũ (do build-light-index bị lỗi lessons-api.js).