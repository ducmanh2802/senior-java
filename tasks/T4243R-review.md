# T4243R — Fact-check nội dung mới của T4243

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4243 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

scenario-258 (4 lỗi kỹ thuật):
1. Lỗi: Bước 1 lấy pg_basebackup từ primary hiện tại (sau khi DELETE) → sẽ sao lưu dữ liệu bị xóa. Sửa: dùng base backup 02:00 đã có, áp dụng WAL đến 13:00.
2. Lỗi: Logical replication tạo CREATE PUBLICATION trên instance khôi phục (subscriber) thay vì trên replica (publisher); CREATE SUBSCRIPTION chạy trên instance khôi phục kết nối đến replica nhưng replica không có publication. Sửa: tạo PUBLICATION trên replica, tạo SUBSCRIPTION trên instance khôi phục.
3. Lỗi: {{pg_checksum}} không phải hàm/view PostgreSQL hợp lệ trong SQL. Sửa: thay bằng COUNT(*).
4. Lỗi: Lệnh bash pg_basebackup -h primary sai (lấy từ primary đã bị DELETE). Sửa: cp base backup 02:00 vào data directory.

Các scenario khác (244-257, 259-260): đã đọc toàn bộ, không phát hiện lỗi kỹ thuật.
