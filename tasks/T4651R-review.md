# T4651R — Fact-check nội dung mới của T4651

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4651 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 10 câu mới của T4651 trong js/data/quiz-java.js (qz-core-095 → qz-core-104, topic core): khởi tạo static/instance (qz-core-095), diamond default conflict (qz-core-096), string pool (qz-core-097), suppressed exception multi (qz-core-098), generic null safety (qz-core-099), final field + constructor chaining (qz-core-100), pattern matching instanceof Java 16+ (qz-core-101), String immutability (qz-core-102), equals/hashCode contract multi (qz-core-103), try/finally return order (qz-core-104).

Không có lỗi kiến thức (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không ${ trong template literal), không chữ nước ngoài lẫn vào. Đáp án và giải thích đúng chuẩn Java 17/21. Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có ở HEAD.

node scripts/validate.js → OK.
