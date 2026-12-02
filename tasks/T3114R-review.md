# T3114R — Fact-check nội dung mới của T3114

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3114 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- english-295: Sửa dịch thuật sai "Idempotency key (khóa bất đẳng thức)" → "Idempotency key (khóa bất biến)". "Bất đẳng thức" nghĩa là inequality (bất đẳng thức toán học), trong khi idempotent = bất biến (f(f(x)) = f(x)).
- Các câu hỏi english-294, english-296, english-297, english-298: Không phát hiện lỗi kỹ thuật, markup, hay số liệu vô căn cứ. Nội dung đúng với Java 17/21, Spring Boot 3.x, PostgreSQL 15, Kafka 3.x.
- Đã chạy `node scripts/build-light-index.js` và `node scripts/validate.js` → OK.
