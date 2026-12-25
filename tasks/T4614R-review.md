# T4614R — Fact-check nội dung mới của T4614

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4614 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- scenario-261: bỏ "checksum aggregates" (PostgreSQL không có aggregate checksum SQL; data checksum là per-page, kiểm tra tự động khi đọc trang) → đổi thành "SELECT count(*), min(id), max(id) so với snapshot 14:59; truy vấn mẫu dữ liệu từng module nghiệp vụ".
- scenario-264: `# recovery.conf / postgresql.auto.conf` → `# postgresql.auto.conf (PG 12+: recovery.conf đã bị xoá) + tạo file standby.signal` (tiêu chuẩn PostgreSQL 15, recovery.conf bị xoá từ PG 12).
- Các câu còn lại (262, 263, 265, 266): không có lỗi kỹ thuật, giữ nguyên.
- quiz-spring.js có lỗi validate nhưng đã tồn tại ở HEAD (file của T12, không thuộc task này → không sửa, theo luật 3/5 AGENTS.md).
- validate.js q-scenario.js → OK; check-owned.js → OK.
