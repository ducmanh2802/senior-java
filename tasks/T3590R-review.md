# T3590R — Fact-check nội dung mới của T3590

Status: DONE
Agent: opencode
Owns: `js/data/quiz-patterns.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3590 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. 13 câu hỏi mới (qz-patterns-020 đến qz-patterns-032) đều đúng kỹ thuật, markup hợp lệ, không ký tự nước ngoài lẫn vào, schema quiz hợp lệ (multi-select có đủ `multi: true`, `answer` mảng tăng dần, `q` ghi "(Chọn 2)"). Đã chạy `node scripts/validate.js` → OK, `node scripts/build-light-index.js` → OK, `node scripts/check-owned.js tasks/T3590R-review.md` → OK.
