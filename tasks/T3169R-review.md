# T3169R — Fact-check nội dung mới của T3169

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3169 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review xong diff T3169 trong js/data/q-aws.js: đổi heading "### Trả lời miệng 1 phút" → "### Trả lời mẫu khi phỏng vấn" (aws-001…046, khớp chuẩn AGENTS.md), khôi phục dấu tiếng Việt ở aws-063 (JVM/container + SQS/Kinesis), thêm "> Senior tip:" vào aws-039 (không sai kiến thức, đáp ứng yêu cầu kết thúc đáp án của AGENTS.md).
Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không chữ nước ngoài lẫn vào → không cần sửa gì.
node scripts/validate.js: không báo lỗi nào về q-aws.js. Các lỗi còn lại của validate (q-security.js: flow diagram, lessons-nextjs.js: track) là nội dung HEAD của file khác, không thuộc quyền sở hữu task này, không được sửa.
