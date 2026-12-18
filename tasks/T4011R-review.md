# T4011R — Fact-check nội dung mới của T4011

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4011 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- architecture-102: Sửa cú pháp sequence diagram `TracingUI ->> TracingUI` → `TracingUI -> TracingUI` (spec chỉ hỗ trợ `->`, `-->`, `<->`)
- Các câu hỏi architecture-100 đến architecture-105: nội dung kỹ thuật đúng, không có lỗi API/flag/mặc định/số liệu vô căn cứ, không có chữ nước ngoài lẫn vào, markup hợp lệ sau khi sửa.
