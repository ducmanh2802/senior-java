# T3237R — Fact-check nội dung mới của T3237

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccao-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3237 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review toàn bộ diff của T3237 trên `js/data/quiz-ccao-1.js`. Thay đổi chính là dịch giải thích (explain) từ tiếng Việt sang tiếng Anh cho các câu hỏi qz-ccao-013 đến qz-ccao-105. Nội dung kỹ thuật về Claude (Projects, Claude Code, MCP, knowledge cutoff, custom instructions, connectors, prompt injection, data minimization, v.v.) được bảo toàn chính xác. Không có lỗi markup, không có backtick/`${` trong template literal. Validation `node scripts/validate.js` → OK (không lỗi liên quan quiz-ccao-1.js). Không có lỗi kiến thức cần sửa.
