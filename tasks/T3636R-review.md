# T3636R — Fact-check nội dung mới của T3636

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3636 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- concurrency-011 (Ví dụ đời thực): sửa 1 lỗi cơ chế trong câu mới của T3636 — câu cũ "BrokenBarrierException chỉ xảy ra khi thread đang chờ bị interrupt/timeout..." dễ hiểu ngược là chính thread bị interrupt/timeout nhận BrokenBarrierException. Đã kiểm chứng bằng chương trình Java trên JDK 17: thread tự timeout nhận TimeoutException, thread tự bị interrupt nhận InterruptedException, chỉ các thread đang chờ khác mới nhận BrokenBarrierException (và thread chạy barrier action lỗi nhận exception gốc). Đã sửa thành "CyclicBarrier chỉ broken khi một thread đang chờ bị interrupt/timeout hoặc barrier action ném lỗi; các thread đang chờ khác khi đó nhận BrokenBarrierException". Phần còn lại của câu (worker lỗi trước điểm hẹn → barrier không đủ party → các worker khác treo ở await) đúng, giữ nguyên. Đổi "chờ ở barrier" → "chờ ở cổng" cho Semaphore đúng.
- concurrency-012: đổi tiêu đề "Trả lời miệng 1 phút" → "Trả lời mẫu khi phỏng vấn" — đúng chuẩn mục 6, không lỗi kỹ thuật.
- concurrency-014: cả ba sửa đúng — (1) CompletableFuture async không executor trên commonPool parallelism=1 vẫn xếp hàng trên worker đó, không tự tạo thread không giới hạn; (2) sơ đồ work stealing trộm T8 ở đầu FIFO (đầu trái, task cũ) thay vì T1 ở đầu LIFO; (3) 8 core → commonPool 7 worker, 3 kẹt + 4 còn lại nhất quán số học.
- concurrency-017: câu spurious wakeup mới đúng cơ chế (thread chờ có thể thức dậy dù không ai signal nên dùng if sẽ remove() trên queue rỗng); giữ nguyên, không sửa thêm phần ví dụ cũ.
- concurrency-018: thêm bước volatile write khi mô phỏng lại kịch bản an toàn + ghi rõ "(kịch bản mô phỏng lại)" đúng; happens-before giữa ghi bps và volatile write đúng.
- concurrency-020: tách namespace đúng — ThreadPoolTaskExecutor dùng spring.task.execution.shutdown.await-termination(-period), ThreadPoolTaskScheduler dùng spring.task.scheduling.shutdown.await-termination(-period).
- Không phát hiện lỗi markup hay chữ nước ngoài lẫn vào trong các dòng mới; không sửa nội dung có từ HEAD, không thêm/xoá mục. `node scripts/validate.js` → OK — không có lỗi.
