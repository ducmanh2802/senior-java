# T2923R — Fact-check nội dung mới của T2923

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2923 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review qz-testing-041 → qz-testing-050 trong js/data/quiz-spring.js (nội dung mới của T2923):
- Kỹ thuật: đúng (Spring Boot 3.x, JUnit 5, Mockito, Testcontainers). Không có API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ.
- Markup: đúng cú pháp {{}}, không backtick nội dung, không ${, không HTML.
- Không có lỗi kiến thức cần sửa → không chỉnh nội dung.
index-light.js đã chứa 10 id mới (up-to-date, không cần sinh lại).
validate.js: không lỗi nào thuộc quiz-spring.js. Còn lại là lỗi cũ trong các file không sở hữu (q-frontend.js, q-java.js, bugs.js, lessons-collections.js) nên validate toàn repo không in OK; nằm ngoài quyền sở hữu task này, không tự sửa.
