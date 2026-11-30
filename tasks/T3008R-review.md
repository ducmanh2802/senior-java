# T3008R — Fact-check nội dung mới của T3008

Status: DONE
## Notes
Sửa qz-concurrency-087: option 'Thread.start() happens-before mọi action trong thread con' thực ra đúng theo JMM, gây 3 đáp án đúng; đổi thành phủ định để đáp án [0,1] đúng và cập nhật explain. Các lỗi validate còn lại (lessons-jpa.js syntax, lessons-modern.js, projects/path/index-light) thuộc file không sở hữu, không sửa. index-light.js không regenerate được do lessons-jpa.js lỗi syntax (file không sở hữu).
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3008 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
