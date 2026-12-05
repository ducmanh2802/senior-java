# T3168R — Fact-check nội dung mới của T3168

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3168 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- aws-105: Đã sửa follow-up questions từ tiếng Anh sang tiếng Việt (topic 'aws' không phải 'english'); tag "ngân hàng" → "banking" (tags dùng thuật ngữ tiếng Anh).
- aws-110: Không có lỗi kỹ thuật, markup, hay ngôn ngữ. Nội dung về failback active-passive, reverse replication, canary, reconciliation, idempotency, fencing đều đúng chuẩn Aurora Global Database.
- Validate: `node scripts/validate.js` chạy OK cho q-aws.js (các lỗi hiển thị là pre-existing ở lessons-nextjs.js).
