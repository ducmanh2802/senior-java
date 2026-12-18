# T4014R — Fact-check nội dung mới của T4014

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4014 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

security-056: nội dung mới của T4014 chỉ bổ sung cụm cuối câu trả lời mẫu ("…lộ credential IAM, khiến dữ liệu khách hàng bị rò rỉ."), đưa câu trả lời mẫu từ ~145 lên ~151 từ (đủ ≥ 150 theo yêu cầu T4014). Nội dung nhất quán với ví dụ đời thực đã có trong cùng câu (credential IAM dùng truy cập S3 dữ liệu khách hàng), đúng cơ chế SSRF → IMDS → IAM credential → rò rỉ dữ liệu; không lỗi markup, không lẫn chữ nước ngoài. Không có lỗi kiến thức cần sửa. node --check OK; check-owned: OK. validate.js báo lỗi labs-thread-test.js (file dư của agent khác, không thuộc task này, không sửa theo quy định chỉ sửa file sở hữu).
