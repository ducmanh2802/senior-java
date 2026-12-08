# T3381R — Fact-check nội dung mới của T3381

Status: DONE

Agent: opencode
Owns: `js/data/q-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3381 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- osnet-031: sửa typo p9nh -> p99; "phỏng viên" -> "phỏng vấn".
- osnet-033: sửa kỹ thuật TIME_WAIT ~60s do TCP_TIMEWAIT_LEN, không phải tcp_fin_timeout (tcp_fin_timeout điều khiển FIN_WAIT_2); SO_REUSEPORT có API NIO từ Java 9; sửa backtick trong template literal.

