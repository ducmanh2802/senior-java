# T3822R — Fact-check nội dung mới của T3822

Status: DONE
Agent: opencode
Owns: `js/data/lessons-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3822 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review lesson-design-029 (Chain of Responsibility) và lesson-design-030 (State pattern) trong js/data/lessons-design.js.
- Kiến thức/markup: KHÔNG có lỗi (cơ chế CoR/State, so sánh CoR vs Decorator vs Strategy, ví dụ Spring FilterChain, transition đơn hàng đều đúng kỹ thuật; không backtick/`${` trong template literal; ~~~java cân đối).
- Kiểm thử Java: node scripts/test-lessons.js lesson-design-029 → 6/6 PASS; lesson-design-030 → 8/8 PASS.
- node scripts/validate.js: sạch cho lessons-design.js (các LỖI còn lại trong quiz-java.js, labs-sql-2.js, index-light.js là file không thuộc quyền sở hữu task này, không sửa).
- node scripts/check-owned.js tasks/T3822R-review.md → OK.
