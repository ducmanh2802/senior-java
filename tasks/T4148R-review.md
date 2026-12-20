# T4148R — Fact-check nội dung mới của T4148

Status: DONE
Agent: opencode
Owns: `js/data/q-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4148 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

osnet-050 (sửa lỗi kỹ thuật): close() với SO_LINGER tắt (mặc định, lingerSeconds=-1) KHÔNG block chờ ACK — close() thường trả về ngay, TCP giữ TIME_WAIT ở nền. Chỉ block chờ ACK khi bật SO_LINGER với linger > 0. Đã sửa phần "Tóm tắt", mục "Cách close() hoạt động trong Java" và comment mã. osnet-051 (initcwnd/slow start) và osnet-052 (TCP backpressure) đã kiểm tra: không có lỗi kiến thức, tham chiếu osnet-036 (TFO) và osnet-002 (TIME_WAIT) hợp lệ.
node scripts/validate.js → OK. node scripts/check-owned.js → OK.