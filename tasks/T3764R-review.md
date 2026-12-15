# T3764R — Fact-check nội dung mới của T3764

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3764 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- `concurrency-093` (Trả lời mẫu): câu "carrier thread bị giữ, không mounts ra cho task khác" sai động từ/cơ chế lẫn tiếng Anh — sửa thành "không unmount được khỏi carrier để nhường cho task khác" (pinning = virtual thread không unmount khỏi carrier).
- `concurrency-094` (Trả lời mẫu): (1) "bị bọc trong CompletionException khi gọi join/get" sai với `get()` — `join()` ném `CompletionException`, còn `get()` ném `ExecutionException` bao lỗi gốc (đối chiếu bảng đúng sẵn trong `concurrency-100` cùng file); đã tách rõ hai trường hợp. (2) "cần cancellation token hoặc StructuredTaskScope nếu muốn hủy thật" thiếu điều kiện: `StructuredTaskScope` trên JDK 21 là preview và timeout chỉ hủy thật khi tác vụ tuân thủ interrupt/cờ hủy — đã sửa thành "hủy kèm interrupt/cờ hủy mà tác vụ tuân thủ (StructuredTaskScope trên JDK 21 là preview)".
- Các đoạn mới còn lại đã đọc đối chiếu, không có lỗi kỹ thuật: `concurrency-092` (OOM: flag HeapDump/ExitOnOutOfMemoryError, JFR, NMT, MAT dominator/GC roots đều đúng), `concurrency-093` còn lại (`spring.threads.virtual.enabled=true`, JEP 491/JDK 24, JFR VirtualThreadPinned), `concurrency-095` (bulkhead: Little's Law 50 rps × 0,7 s ≈ 35, semaphore/circuit breaker), `concurrency-096` (Disruptor single-writer/false sharing), `concurrency-098` (thêm actor RingBuffer vào sơ đồ seq, khớp các dòng mũi tên), `concurrency-099` (câu cuối về Semaphore giới hạn tài nguyên phía sau virtual thread).
- Kiểm chứng: `node --check js/data/q-concurrency-jvm.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo còn lại thuộc file khác, ngoài phạm vi); `node scripts/check-owned.js tasks/T3764R-review.md` → `check-owned: OK`. Không sửa nội dung ở HEAD, không thêm/xoá mục, không commit.
