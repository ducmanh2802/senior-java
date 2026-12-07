# T3306R — Fact-check nội dung mới của T3306

Status: DONE

## Notes
Đã sửa 2 lỗi markup trong quiz-spring.js:
- qz-spring-978: inline code `{{"/api/{version}"}}` chứa dấu `{}` lồng nhau → đổi sang code block `~~~text "/api/{version}" ~~~`
- qz-spring-979: inline code `{{@ImportHttpServices(group = "...", types = {...})}}` chứa dấu `{}` lồng nhau → đổi sang code block `~~~text @ImportHttpServices(group = "...", types = {...}) ~~~`
Chạy `node scripts/validate.js` → OK. Chạy `node scripts/build-light-index.js` → index-light.js đã cập nhật.
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3306 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
