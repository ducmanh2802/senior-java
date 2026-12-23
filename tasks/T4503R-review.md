# T4503R — Fact-check nội dung mới của T4503

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4503 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- errors fixed by lesson-spring-042:
  1. exercises[0].prompt: bỏ `<I, O>` trong `{{ChunkRunner<I, O>}}` (validator warn "thẻ HTML thô" vì `<I` khớp thẻ `<i>`) → viết lại là `{{ChunkRunner}}` + mô tả generic bằng chữ. Không đổi logic.
- fact-check kỹ thuật (Spring Batch 5 Boot 3.x vs Batch 6 Boot 4.x, Java 17): toàn bộ claim trong body đã kiểm với tài liệu chính thức và ĐÚNG — ResourcelessJobRepository là mặc định của `@EnableBatchProcessing`/`DefaultBatchConfiguration` ở Batch 6 (không lưu metadata → không restart); `spring-boot-starter-batch-jdbc` tồn tại ở Boot 4.x để lưu BATCH_* vào DB; `@EnableJdbcJobRepository` thực sự có ở Batch 6; `chunk(int, PlatformTransactionManager)` deprecated từ 6.0, dùng `chunk(int).transactionManager(tx)`; retry Batch 6 chạy tại chỗ trong cùng transaction chunk (Spring Framework 7), không phục hồi lỗi làm hỏng transaction (deadlock PostgreSQL, JPA flush fail) → khuyên khai báo skippable. Các yêu cầu khác (skipLimit chung read/process/write, skipListener một lần/item, writer skip thì rollback+scan từng item, JobInstanceAlreadyCompleteException chỉ khi COMPLETED) cũng đúng.
- `related: ['spring-132','spring-177','spring-178','spring-020']`: 4 id đều là câu hỏi thật có trong js/data/q-spring-data.js.
- Khác: không sửa văn phong, bố cục, không thêm/xoá mục; không chạm file core/index.html. validate.js: không còn lỗi/cảnh báo nào của lessons-spring.js. test-lessons.js lesson-spring-042: reference pass 7/7 + 6/6, starter compile được và không pass hết. check-owned.js: OK.
