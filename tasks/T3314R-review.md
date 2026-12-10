# T3314R — Fact-check nội dung mới của T3314

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3314 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 17 modified questions in js/data/quiz-spring.js (qz-spring-969/970/971, qz-testing-061/062/064/065/069/070, qz-db-941/942/943/945/946/947/948/950). Không có lỗi kỹ thuật (API/flag, mặc định, cơ chế, số liệu), không có lỗi markup (không backtick, không `${`, không HTML), không chữ nước ngoài lẫn vào. Tất cả nội dung đúng chuẩn Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15. `node scripts/validate.js` → OK.
