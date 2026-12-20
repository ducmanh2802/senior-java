# T4135R — Fact-check nội dung mới của T4135

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4135 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. 3 câu hỏi mới (microservices-176 BFF, microservices-177 Istio/retry amplification, microservices-178 outbox+Debezium tracing) đã review kỹ: đúng kiến thức (Java 17/21, Spring Boot 3.x, Kafka 3.x), markup hợp lệ (~~~seq/~~~java/bảng, không backtick, không `${`), không có chữ nước ngoài lẫn vào, ids không trùng. node --check OK, validate.js OK, check-owned OK. Không sửa nội dung HEAD, không thêm/xoá mục.
