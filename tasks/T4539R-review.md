# T4539R — Fact-check nội dung mới của T4539

Status: DONE
Agent: opencode
Owns: `js/data/q-claude.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4539 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- claude-012.a: sửa inline code `{{thinking: { type: "enabled", budget_tokens: N }}}` chứa dấu `{ }` lồng nhau (viết lại thành `block {{thinking}} ({{type: "enabled"}}) với {{budget_tokens: N}}`) để markup parser hiển thị đúng.
- Các thay đổi model ID giả (claude-*-5-5 → ID thật), xóa model Fable giả, xóa trùng "Trả lời mẫu khi phỏng vấn" ở claude-003 do T4539 đã sửa trong diff, không cần can thiệp thêm.
- Không có lỗi kiến thức còn lại trong nội dung mới của T4539 thuộc quyền sở hữu q-claude.js.
