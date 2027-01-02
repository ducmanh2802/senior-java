# T4901R — Fact-check nội dung mới của T4901

Status: DONE

Notes: Review diff HEAD→working tree của js/data/q-aws.js. Các thay đổi mới là sửa lỗi kỹ thuật/số liệu (scale 500→500.000 task, traffic 21.6GB→21.6TB, NAT 970 USD nhất quán; endpoint cost ~22 USD/tháng; max-lifetime idle_session_timeout; RDS Proxy "có thể giảm tới ~66%"; endpoint per AZ; cost answer mở rộng). Không còn lỗi API/flag bịa. validate.js OK.
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4901 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
