# T3824R — Fact-check nội dung mới của T3824

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3824 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lab-sql-101: Không có lỗi kỹ thuật. Deadlock 3 đỉnh (303→101→202→303) do khóa theo chiều chuyển tiền; giải pháp khóa theo id tăng dần toàn cục đúng chuẩn.
- lab-sql-102: Không có lỗi kỹ thuật. Implicit cast BigDecimal→numeric phá index, khoảng trắng gây 22P02, leading zero mất khi ép số; sửa bind String + chuẩn hoá E.164 đúng.
- lab-sql-103: Không có lỗi kỹ thuật. Hai thứ tự khóa toàn cục khác nhau (số dư giảm dần vs id tăng dần) tạo deadlock 2 đỉnh; tách thứ tự khóa khỏi thứ tự xử lý đúng gốc.
Chạy `node scripts/validate.js` → OK — không có lỗi.
