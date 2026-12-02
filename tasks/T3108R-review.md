# T3108R — Fact-check nội dung mới của T3108

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3108 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `lab-sql-077` (artifact `pg-locks-snapshot.txt`): sửa nhãn TX bị hoán đổi ở 2 dòng chú thích tuple. Tuple lock (ExclusiveLock, granted = t) là vị trí xếp hàng của phiên ĐANG CHỜ trên dòng nó chờ: pid 18422 (TX1) có tuple lock trên 0/15 (W2) ⇒ TX1 chờ W2; pid 18423 (TX2) có tuple lock trên 0/14 (W1) ⇒ TX2 chờ W1. Chú thích cũ ghi "0/14 … TX2 da UPDATE, TX1 dang cho" và "0/15 … TX1 da UPDATE, TX2 dang cho" — ngược với log deadlock (TX1=18422 UPDATE W1 lúc 10.470, TX2=18423 UPDATE W2 lúc 10.481) và với phần Trả lời/Dẫn chứng/Rubric. Đã sửa thành: 0/14 (W1) TX1 da UPDATE, TX2 dang cho; 0/15 (W2) TX2 da UPDATE, TX1 dang cho.
- `lab-sql-076`: không có lỗi kiến thức (cơ chế ép kiểu ngầm date→timestamp, Filter (booking_date)::timestamp, index composite mất phần booking_date, số liệu EXPLAIN/pg_stat_statements đều nhất quán).
- `node scripts/validate.js` → OK — không có lỗi.
