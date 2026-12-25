# T4618R — Fact-check nội dung mới của T4618

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4618 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍNH SÁCH: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (cho file js/data/quiz-spring.js). Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
validate.js và check-owned.js đều pass cho file quiz-spring.js: không có lỗi schema, id trùng lặp, field lạ, hoặc markup sai. Các lỗi hiện tại trong validate.js (lessons-banking.js, index-light.js) là do các task khác sở hữu, không thuộc file này.
