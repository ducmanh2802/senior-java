# T3119R — Fact-check nội dung mới của T3119

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3119 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 10 câu trắc nghiệm mới của T3119 (qz-concurrency-096 → qz-concurrency-105, topic concurrency, đã thêm vào cuối file):
- qz-concurrency-096: wait() không giữ monitor → IllegalMonitorStateException — ĐÚNG.
- qz-concurrency-097: newFixedThreadPool(10) hàng đợi LinkedBlockingQueue không giới hạn → heap phình/OOM trước khi từ chối — ĐÚNG.
- qz-concurrency-098: join() ném CompletionException (unchecked); get() ném ExecutionException + InterruptedException (checked) — ĐÚNG.
- qz-concurrency-099: CHM get+put không atomic (lost update), dùng merge/compute — ĐÚNG.
- qz-concurrency-100: DCL cần volatile để ngăn reorder instance chưa khởi tạo xong — ĐÚNG.
- qz-concurrency-101: jstack in "Found one Java-level deadlock" xác nhận deadlock — ĐÚNG.
- qz-concurrency-102: virtual thread không pool (per-task), không tăng throughput CPU-bound — ĐÚNG.
- qz-concurrency-103: LongAdder cao nhất throughput tranh chấp cao — ĐÚNG.
- qz-concurrency-104: volatile không đủ cho count++ và check-then-act — ĐÚNG.
- qz-concurrency-105: supplyAsync không executor dùng commonPool, blocking I/O làm cạn pool — ĐÚNG.

Không có lỗi kỹ thuật (Java 17/21), không lỗi markup (không backtick/`${` trong template literal, câu multi có "(Chọn 2)" và answer tăng dần). Không chỉnh văn phong, không thêm/xoá mục. node scripts/validate.js → OK.
