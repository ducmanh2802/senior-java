# T3981R — Fact-check nội dung mới của T3981

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3981 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
validate.js → OK, check-owned: OK. Không có lỗi kỹ thuật phát hiện trong nội dung mới (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ). Nội thay đổi bao gồm:
- Thêm `### Cơ chế từng bước` từng bước giải thích cơ chế (cái gì → vì sao cần → hoạt động thế nào → ví dụ → lỗi hay gặp → trả lời phỏng vấn) cho các scénario payment/redis/Kafka/coupon/flash sale/capacity limits
- Mở rộng đáp án mẫu với chi tiết thêm về idempotency, outbox pattern, traffic shadow testing, benchmark p99, dashboard tách timeout/reject/unknown
- Cả hai đều tuân thủ standard markup, không có ký tự backtick hay `${` bên trong template literal, và kỹ thuật đúng Java 17/21, Spring Boot 3.x.
