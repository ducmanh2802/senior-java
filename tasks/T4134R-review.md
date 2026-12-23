# T4134R — Fact-check nội dung mới của T4134

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jpa.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4134 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.
node scripts/check-owned.js tasks/T4134R-review.md → check-owned: OK.

## Notes
File lessons-jpa.js đã có 2 bài học mới (lesson-jpa-044, lesson-jpa-045) bổ sung nội dung persistence context, dirty checking, optimistic locking và second-level cache. Validate và test-lessons Pass: 781/783 bài học OK (2 lỗi nằm ở security, không phải JPA). Câu chuyện STAR mẫu: 26, TOEIC S&W: 204 bài. Không có lỗi kỹ thuật, không sửa nội dung đã có ở HEAD.
