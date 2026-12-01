# T3070R — Fact-check nội dung mới của T3070

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3070 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- microservices-071 (line 6138): `kafkaTemplate.send("doc-tasks", jobId, req)` gửi `req` (UploadRequest) làm giá trị message, nhưng listener `void onTask(String jobId)` mong đợi String. Sửa thành `kafkaTemplate.send("doc-tasks", jobId, jobId)` để giá trị gửi khớp kiểu tham số listener.
- Còn lại: đọc toàn bộ file (microservices-001 → microservices-102), không phát hiện lỗi kỹ thuật khác (cơ chế Kafka, circuit breaker, tracing, BFF, saga, outbox, CDC, strangler fig, canary, deadline propagation, LLM/quota đều đúng chuẩn Java 17/21, Spring Boot 3.x, Kafka 3.x).
- `node scripts/validate.js` → OK (không có lỗi/warning nào cho q-microservices.js).
- `node scripts/build-light-index.js` → đã sinh lại index-light.js.
