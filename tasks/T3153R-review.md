# T3153R — Fact-check nội dung mới của T3153

Status: DONE
Agent: opencode
Owns: `js/data/quiz-claude.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3153 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

T3153 chỉ thêm field `level:` (mid/senior/lead) vào 220 câu hỏi trắc nghiệm `qz-claude-001..220` trong `js/data/quiz-claude.js` (diff: 220 insertions, 0 xóa nội dung câu hỏi). Toàn bộ giá trị `level` hợp lệ enum và đặt ngay sau `topic` theo AGENTS.md §10. `node scripts/validate.js` không báo lỗi nào cho `quiz-claude.js`. Các lỗi còn lại từ validate.js (q-spring-data.js backtick, bugs.js related index, assess warnings, related-index.js cũ) nằm ngoài quyền sở hữu của task này, không sửa. Không có lỗi kiến thức trong nội dung mới (level field) cần sửa.
