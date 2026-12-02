# T3115R — Fact-check nội dung mới của T3115

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3115 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thuật. Tất cả câu hỏi mới (qz-db-941 đến qz-db-950, qz-db-007 đến qz-db-030, qz-api-009 đến qz-api-036, qz-spring-021 đến qz-spring-029, qz-jpa-021 đến qz-jpa-030, và các câu hỏi cơ bản qz-jpa-901 đến qz-jpa-920, qz-spring-911, qz-spring-912, qz-spring-903 đến qz-spring-910) đều chính xác về mặt kỹ thuật theo chuẩn PostgreSQL 15, Java 17/21, Spring Boot 3.x, Hibernate 6. Markup hợp lệ, không có backtick hay `${` trong template literal. Validation: OK.
