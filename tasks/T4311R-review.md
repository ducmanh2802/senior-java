# T4311R — Fact-check nội dung mới của T4311

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4311 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa trong `js/data/q-ai.js` (nội dung mới của T4311, 10 dòng):
- ai cost/token: "Đo và atribu chi phí theo team" → "Đo và ghi nhận chi phí theo team" (sai viết "atribu").
- ai cost/token, Trả lời mẫu: "đọc actual usage từ response.usage()" → "đọc lượt sử dụng thực từ {{response.usage()}}" (loại từ tiếng Anh lẫn vào; mã inline chưa gắn {{ }}).
Không tìm thấy lỗi kiến thức (API/flag, mặc định, cơ chế, số liệu) trong nội dung mới. validate.js → OK, check-owned: OK.
