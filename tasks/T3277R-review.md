# T3277R — Fact-check nội dung mới của T3277

Status: DONE
Agent: opencode
Owns: `js/data/quiz-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3277 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

T3277 chỉ chỉnh văn phong/viết lại lại các câu hỏi microservices qz-microservices-046→052 (7 câu, không thêm/xoá câu). Đã review kỹ thuật: mọi đáp án đúng vẫn đúng (outbox atomicity 046, service discovery 047, gateway responsibilities 048, distributed tracing 049, Kafka per-partition ordering 050, idempotent+manual-commit retry 051, orchestration cho flow phức tạp 052). Không có lỗi kỹ thuật, markup, hay chữ nước ngoài lẫn vào cần sửa. validate.js → OK.
