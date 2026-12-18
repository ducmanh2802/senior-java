# T4008R — Fact-check nội dung mới của T4008

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4008 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ câu hỏi trắc nghiệm mới (qz-db-933..940, qz-jpa-921..930, qz-sql-057..086, qz-spring-923..962, qz-testing-031..065, qz-security-068..077, qz-api-046..065). Nội dung đúng kỹ thuật theo Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15. Không phát hiện lỗi API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ, lỗi markup, hay ký tự nước ngoài. Validation pass (chỉ cảnh báo file labs-thread-test.js không liên quan đến quiz). Không cần sửa đổi.
