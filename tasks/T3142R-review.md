# T3142R — Fact-check nội dung mới của T3142

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3142 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
không có lỗi — validate.js không báo lỗi cho quiz-cca-2.js; syntax check pass; markup đúng (dùng {{code}}, không backtick lẻ, không ${); không có chữ nước ngoài lẫn vào (chỉ có dấu tiếng Việt); multi-choice đúng format (answer sorted, có "(Choose 2)"); topic 'claude' tồn tại trong topics.js; 55 câu hỏi (21 mid, 25 senior, 9 lead). Các lỗi validator hiện ra (q-spring-data.js ký tự Nhật, index-light.js cũ) là file khác, không thuộc task này.
