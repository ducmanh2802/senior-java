# T4150R — Fact-check nội dung mới của T4150

Status: DONE
Agent: opencode
Owns: `js/data/lessons-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4150 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lesson-osnet-020: `sendProbe()` trong reference code sai lúc đặt `s.lastActivity = now` — trong TCP keepalive thực tế, gói probe không reset bộ đếm idle (chỉ dữ liệu mới đi lại mới reset). Việc probe reset idle timer làm cơ chế keepalive không bao giờ kích hoạt. Sửa: xóa `s.lastActivity = now` khỏi `sendProbe` reference (js/data/lessons-osnet.js:9873-9879). Cập nhật 3 test tương ứng (`probe failures accumulate and reach maxProbes`, `probe acked resets failure count`, `deadConnections lists only dead ones`) dùng khoảng thời gian ngắn hơn không phụ thuộc probe reset lastActivity.
- Không còn lỗi kỹ thuật khác trong js/data/lessons-osnet.js. validate.js → OK, test-lessons.js → tất cả 21 bài osnet pass (732/733, lỗi còn lại là lesson-jpa-041 không thuộc quyền sở hữu).
