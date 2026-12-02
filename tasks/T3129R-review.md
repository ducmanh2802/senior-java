# T3129R — Fact-check nội dung mới của T3129

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3129 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã fact-check 3 câu mới (jpa-109, jpa-110, jpa-111). Sửa 2 lỗi kiến thức:
- jpa-109 (pitfall Failover): nói "id có thể lùi ⇒ setval hoặc restart toàn bộ instance" là sai cơ chế. Đúng ra: standby chỉ ở mức WAL cuối, giá trị primary cũ đã phát từ cache có thể bị phát lại (trùng khoá); remediation là setval sequence lên trên giá trị lớn nhất đã dùng trước khi mở traffic, restart instance không khắc phục. Đã sửa lại.
- jpa-110 (Tóm tắt): "JPQL constructor ... không có window function, CTE" mâu thuẫn với chính body (Hibernate 6 có nhưng rườm rà) và với câu hỏi ("không diễn tả gọn"). Sửa thành "không diễn tả gọn được ...".
- jpa-111: không có lỗi. Các số liệu trong "Ví dụ đời thực" là ví dụ minh hoạ, giữ nguyên.
node scripts/validate.js → OK — không có lỗi.
