# T4168R — Fact-check nội dung mới của T4168

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4168 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lab-sql-111: SQLState '40001' (serialization_failure) viết nhầm cho deadlock — deadlock đúng là SQLState '40P01' (deadlock_detected). Sửa ở 4 chỗ: answer dòng retry (line 9589), phòng ngừa code Java (line 9595), Senior tip (line 9597), rubric phòng ngừa (line 9603).
- lab-sql-114: "PostgreLayout" viết nhầm trong answer — sửa thành "PostgreSQL" (line 9923).
- Không có lỗi kiến thức khác trong labs-sql-2.js. node scripts/validate.js → OK cho file sở hữu (lỗi báo về quiz-java.js là đã có trước, không liên quan).
