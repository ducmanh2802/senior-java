# T3866R — Fact-check nội dung mới của T3866

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3866 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. 5 câu trả lời được mở rộng (jvm-066, jvm-070, jvm-071, jvm-072, jvm-073) đều chính xác kỹ thuật:
- jvm-066: thêm alert working set 80% limit, so sánh memory.current/memory.max
- jvm-070: thêm finally placement, RequestContextHolder auto-cleanup, virtual thread GC pressure
- jvm-071: thêm orTimeout/completeOnTimeout, graceful shutdown @PreDestroy, thread naming, metrics, virtual thread executor + semaphore
- jvm-072: thêm stack trace rõ hơn, preview API hạn chế deadline, stable alternative virtual thread + CF.allOf, adapter interface
- jvm-073: thêm benchmark JFR + HDR Histogram corrected latency, chạy 30-60 phút, canary production
validate.js → OK, check-owned.js → OK
