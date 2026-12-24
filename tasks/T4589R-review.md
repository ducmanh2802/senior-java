# T4589R — Fact-check nội dung mới của T4589

Status: DONE
Agent: opencode
Owns: `js/data/lessons-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4589 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lesson-sql-025: câu trắc nghiệm "PARTITION BY trong LAG?" ghi answer: 0 ("bắt buộc") là SAI — PARTITION BY là tuỳ chọn trong LAG/LEAD (bỏ qua thì toàn bộ kết quả là một partition). Sửa answer thành 1 ("tuỳ chọn") và explain khớp. Còn lại nội dung mới (lesson-sql-024, lesson-sql-025) đã review: không có lỗi kỹ thuật, markup sạch, không có backtick/`${` trong template literal.
- node scripts/validate.js → OK. node scripts/test-lessons.js lesson-sql-024/025 → pass. check-owned: OK.