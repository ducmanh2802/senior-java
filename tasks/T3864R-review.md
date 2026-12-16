# T3864R — Fact-check nội dung mới của T3864

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3864 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Sửa lỗi kỹ thuật trong nội dung mới của T3864 (chỉ file sở hữu `js/data/q-sql.js`), không sửa nội dung đã có ở HEAD:

- sql partitioning answer (`### Trả lời mẫu khi phỏng vấn`): xóa tuyên bố sai "pg_partman không tạo sub-partition tự động" từ danh sách bẫy (pg_partman hỗ trợ tạo sub-partition). Giữ lại "PK thiếu partition key" và "quá nhiều partition làm planner chậm".
- window function answer (`### Trả lời mẫu khi phỏng vấn`, ROW_NUMBER lấy giao dịch mới nhất mỗi tài khoản): thêm `NULLS LAST` vào `ORDER BY created_at DESC NULLS LAST, id DESC` để khớp với tuyên bố "NULLS LAST tránh NULL được coi là mới nhất" (không có nó, NULL sẽ xếp đầu khi DESC).

validate.js → OK. check-owned → OK (chỉ q-sql.js). Không commit.
