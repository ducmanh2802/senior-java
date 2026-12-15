# T3760R — Fact-check nội dung mới của T3760

Status: DONE
Agent: opencode
Owns: `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3760 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Sửa 1 lỗi kỹ thuật trong nội dung mới (qz-osnet-041, đáp án D): thời gian TIME_WAIT là 2×MSL (~60s trên Linux), cố định theo kernel — KHÔNG do net.ipv4.tcp_fin_timeout điều khiển (cái đó dành cho FIN_WAIT_2). Các câu hỏi mới khác (qz-osnet-041, 044→050) đã kiểm tra kỹ thuật, markup và syntax — không còn lỗi. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
node scripts/validate.js → OK. node scripts/check-owned.js → OK.
