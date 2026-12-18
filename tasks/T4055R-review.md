# T4055R — Fact-check nội dung mới của T4055

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4055 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lab-thread-079: Sửa alert ngưỡng "5 phút" → "1 phút" (vì last_success cách nhau 90s không > 5 phút; 90s > 1 phút thì mới đúng). Điều chỉnh thời điểm alert log từ 09:05:00 → 09:05:31 để last_success=09:04:30 đủ cũ hơn ngưỡng 1 phút.
- lab-thread-080: Sửa lỗi markup `{{LinkedBlockingQueue<>()}er}}` → `{{LinkedBlockingQueue<>()}}` (thừa ký tự `er` trong delimiters).
