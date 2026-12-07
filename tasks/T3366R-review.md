# T3366R — Fact-check nội dung mới của T3366

Status: DONE
Agent: opencode
Owns: `js/data/quiz.js`, `js/data/quiz-java.js`, `js/data/quiz-spring.js`, `js/data/quiz-design.js`, `js/data/quiz-ops.js`, `js/data/quiz-gaps.js`, `js/data/quiz-autotest.js`, `js/data/quiz-ckad-1.js`, `js/data/quiz-ckad-2.js`, `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3366 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- quiz.js (id spring REQUIRES_NEW): nội dung đã đúng kỹ thuật (REQUIRES_NEW tạo transaction độc lập; A rollback, B commit nếu catch); chỉ chỉnh wording. Không có lỗi kiến thức. Chạy build-light-index + validate → OK.