# T3912R — Fact-check nội dung mới của T3912

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3912 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review js/data/q-security.js (topic security, 139 câu hỏi). Nội dung mới so với HEAD là các bản sửa chính tả + mở rộng ngắn trong câu security-011, 012, 006, 009, 010, 008, 003, 024, 025, 026, 027.
- Kỹ thuật (API/flag/cơ chế/số liệu/markup): không tìm thấy lỗi. node scripts/validate.js → OK.
- Chữ nước ngoài lẫn vào nội dung mới: security-027 – "assess exploitability, apply compensating control, document risk + deadline" → "đánh giá khả năng khai thác, áp dụng biện pháp bù đắp, ghi lại rủi ro và hạn xử lý".
- Các từ Anh ở dòng 1247/2400 (triage, T+1h, …) là nội dung cũ đã có tại HEAD, không nằm trong phạm vi review nội dung mới, giữ nguyên.