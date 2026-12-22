# T4274R — Fact-check nội dung mới của T4274

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4274 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review diff q-ai.js (ai-082/ai-083/ai-084 bổ sung câu; sửa dấu/đ từ vựng ở câu cũ). Nội dung mới kỹ thuật đúng, không lỗi markup, không chữ nước ngoài, không có backtick/`${` trong template literal → không cần sửa. Không sửa nội dung đã có ở HEAD. Đã chạy: node --check js/data/q-ai.js (OK), node scripts/validate.js (OK — không có lỗi).
