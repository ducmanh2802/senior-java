# T3307R — Fact-check nội dung mới của T3307

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3307 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `qz-spring-962`: xóa ghi nhắc tiếng Anh còn sót trong `explain` ("Actually exclude true. We choose 2 only…") thay bằng tiếng Việt giải thích rõ exclude property không nằm trong 2 đáp án do câu hỏi chỉ chọn 2.
- `node scripts/validate.js` → OK (không báo lỗi cho quiz-spring.js; các LỖI còn lại nằm ở quiz-gaps.js, không thuộc file này).
