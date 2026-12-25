# T4630R — Fact-check nội dung mới của T4630

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4630 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Sửa chữ tiếng Anh lẫn vào nội dung tiếng Việt:
- qz-behavioral-130: senior tip có "trade-off" và câu tiếng Anh "Stakeholder preferring to know bad news early rather than late." → dịch sang tiếng Việt
- qz-behavioral-133: senior tip có "Khách hàng preferring to choose between options rather than being told no." → dịch sang tiếng Việt
- qz-behavioral-137: senior tip có "deliver trước, measure sau, propose based on data" → dịch sang tiếng Việt
- qz-behavioral-138: câu hỏi có "Which 2 follow-up actions are best?" (tiếng Anh lẫn vào), option 0 và explain có "không dwell on the unknown" → dịch sang tiếng Việt

validate.js → OK (không có lỗi trong quiz-gaps.js; các lỗi báo là trong lessons-collections.js, không thuộc quyền sở hữu task này)
