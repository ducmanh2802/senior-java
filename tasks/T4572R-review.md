# T4572R — Fact-check nội dung mới của T4572

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4572 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Fixed markup: `{{processed_at}}` → `{{code}}processed_at{{/code}}` (pre-existing content, ~line 6507)
- Reviewed sd-152 (hotel booking multi-channel) và sd-153 (warehouse + last-mile delivery): không có lỗi kỹ thuật (tính toán chính xác, conditional update/TTL đúng, SQL PostgreSQL hợp lệ, không API/flag bịa, không số liệu vô căn cứ)
- `related: ['design-006']` hợp lệ (design-006 tồn tại trong q-system-design.js)
- `followups` đúng tên trường (dùng nhất quán trong file)
- validate.js → OK (chỉ warning search-index.js cũ, không liên quan đến thay đổi này)
