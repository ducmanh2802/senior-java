# T4139R — Fact-check nội dung mới của T4139

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4139 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lab-thread-085: trường hợp viết "API ngân hàng đối tác trả lỗi 503 tạm thời" nhưng artifact log là `java.net.ConnectException: Connection refused` (2 sự kiện khác nhau: HTTP 503 ≠ TCP connection refused). Đã sửa về "kết nối đến API bị từ chối (server bảo trì) → ném ConnectException" để nhất quán với artifact và đáp án.
- lab-thread-086/087/088: cơ chế đúng (non-daemon chặn JVM thoát; writeLock exclusive khóa toàn bộ reader; AtomicLong CAS trên 1 biến gây tranh chấp → LongAdder), không lỗi kiến thức cần sửa. Không chỉnh văn phong, độ dài, bố cục, không thêm/xoá mục.
