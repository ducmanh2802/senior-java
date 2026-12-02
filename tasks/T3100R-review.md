# T3100R — Fact-check nội dung mới của T3100

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3100 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
không có lỗi. Hai lab mới (lab-thread-049, lab-thread-050) đều đúng kỹ thuật:
- lab-thread-049: ThreadPoolExecutor unbounded queue → maxPoolSize vô hiệu, chỉ 8 core thread chạy, 5 000 task/s dồn vào queue → OOM heap. Artifact (GC log, jstack, histogram) nhất quán. Fix: bounded queue + CallerRunsPolicy/AbortPolicy, dài hạn Kafka/SQS.
- lab-thread-050: Semaphore bulkhead thiếu finally → permit leak khi RestClientException timeout. 20 permit rò rỉ sau 4h → acquire() chờ vĩnh viễn dù provider khỏe. Artifact (jstack, metrics, provider log) nhất quán. Fix: try/finally release, tryAcquire(timeout)+503, Resilience4j Bulkhead.
Markup sạch: không backtick, không \${, không nested braces trong {{}}, không ký tự lạ, code fence đóng đúng.
