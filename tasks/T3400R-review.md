# T3400R — Fact-check nội dung mới của T3400

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3400 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. 4 câu hỏi mới (concurrency-111, 112, 113, 114) đều đúng kỹ thuật:
- concurrency-111: Process vs Thread, new Thread() vs thread pool — đúng.
- concurrency-112: synchronized, monitor, reentrant, race condition — đúng.
- concurrency-113: CompletableFuture, thenApply/thenCompose/exceptionally, commonPool, executor tùy chọn cho I/O — đúng.
- concurrency-114: ExecutorService shutdown hai pha (shutdown, awaitTermination, shutdownNow), interrupt, InterruptedException khôi phục cờ, Kubernetes grace period — đúng.
Validator không báo lỗi cho 4 câu này. Cú pháp OK. Độ dài đáp án > 5000 ký tự/ câu, đạt yêu cầu.
