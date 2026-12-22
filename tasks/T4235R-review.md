# T4235R — Fact-check nội dung mới của T4235

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4235 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review diff T4235 trên js/data/q-sql.js (sql-007 WINDOW clause, sql-008 partitioned PK, sql-009 running balance): thêm câu kết đáp án, cắt đoạn văn, thêm 3 khối > Senior tip. Không tìm thấy lỗi kỹ thuật (FILTER không kèm window function đúng; PK partitioned table phải chứa partition key; unique enforce cục bộ mỗi partition; summary table ưu tiên MV refresh toàn bộ cho báo cáo lặp đi lặp lại), không có lỗi markup (không backtick/`${` trong phần mới), không có chữ nước ngoài ngoài từ khóa SQL. Giữ nguyên nội dung đã có ở HEAD. validate.js: không lỗi thuộc js/data/q-sql.js (các lỗi còn lại ở lessons-api.js/index cũ là của HEAD, không do file này). check-owned: OK.