# T3826R — Fact-check nội dung mới của T3826

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3826 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `microservices-086`: câu mới "Debezium thường tự xóa dòng outbox sau khi publish (tùy cấu hình connector)" là SAI — Debezium connector chỉ đọc WAL/binlog và ghi ra Kafka, không xóa dòng trong DB và không có cấu hình nào làm việc đó (Outbox Event Router chỉ lọc bỏ DELETE). Đã sửa thành: hoặc xóa dòng ngay trong cùng transaction lúc insert (WAL vẫn chứa INSERT, SMT bỏ qua DELETE), hoặc job xóa định kỳ.
- `microservices-084`: câu mới gán tên topic `order.events.RETRY` cho retry-topic pattern của `@RetryableTopic` — mặc định thật của Spring Kafka là `<topic gốc>-retry-...` và `<topic gốc>-dlt`. Đã sửa câu đó (giữ `.RETRY` là tên minh họa cho pattern viết tay, ghi rõ dạng mặc định).
- `microservices-085`: câu mới "Jackson mặc định bật FAIL_ON_UNKNOWN_PROPERTIES; Spring Boot mặc định tắt" đúng với Jackson 2/Spring Boot 3.x nhưng thiếu phiên bản (Jackson 3 đổi mặc định). Đã thêm "Jackson 2"/"Spring Boot 3.x" ở cả phần thân và đoạn trả lời mẫu.
- Đã rà các câu còn lại có nội dung mới (081, 082, 083, 087, 088, 089, 090): replay về topic gốc, cửa sổ crash/commit offset, `enable.idempotence=true` mặc định ở Kafka 3.x và `max.in.flight` ≤ 5, không giảm được số partition của topic đã tạo, thêm chiều đi/về cho sidecar B trong sơ đồ service mesh — đều đúng, không sửa. Không thấy ký tự Trung/Nhật/Hàn lẫn vào.
- `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T3826R-review.md` → OK.
