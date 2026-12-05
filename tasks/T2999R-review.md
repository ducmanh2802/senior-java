# T2999R — Fact-check nội dung mới của T2999

Status: CANCELLED
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2999 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review file sở hữu `js/data/quiz-ops.js`: 10 câu trắc nghiệm AWS mới từ T2999 (qz-aws-094 → qz-aws-103, gồm 8 câu đơn + 2 câu multi qz-aws-097, qz-aws-103).
Kết quả fact-check: toàn bộ ĐÚNG kỹ thuật (SNS fan-out nhiều subscriber; SnapStart snapshot JVM restore giảm cold start; RDS Multi-AZ = HA/failover tự động, không phải scale đọc; read replica = offload báo cáo + scale đọc ngang, không phải failover/zero-lag ghi; S3 PUT mới strong read-after-write consistency; Glacier Deep Archive = lưu trữ dài hạn, truy xuất hiếm, chi phí thấp nhất; ECS task đọc S3 = IAM task role qua metadata credentials an toàn nhất; VPC Gateway endpoint S3 giữ traffic trong AWS network, không qua internet/NAT; CloudWatch alarm CPU >80% 5 phút = Period 60s × 5 evaluation periods, statistic Average; EventBridge = định tuyến event đến nhiều target + fan-out có filter rule, không phải Kinesis/FIFO/exactly-once/lưu trữ dài hạn).
Markup: không backtick, không `${`, không HTML. Định dạng quiz hợp lệ: câu đơn 4 options không trùng, answer 0..3; câu multi 5 options không trùng, answer khác nhau tăng dần trong范围, `q` có "(Chọn 2)" khớp `answer.length`. Không trùng ID (mỗi ID xuất hiện 1 lần). Không lỗi kiến thức trong file sở hữu → "không có lỗi".

`node scripts/validate.js` đã chạy: không báo lỗi nào cho `quiz-ops.js` / `qz-aws-*`. Còn lại các LỖI nằm trong file KHÔNG thuộc quyền sở hữu T2999R, đã hỏng sẵn trong working tree (không do task này sửa): `q-java.js:15078` lỗi cú pháp (bản HEAD đúng, working-tree bị hỏng bởi tác khác) chặn `build-light-index.js` → `index-light.js` cũ (chưa chứa 10 câu mới); `quiz-autotest.js` lỗi cú pháp `'allure'`; `bugs.js` related ID không tồn tại; `lessons-*.js` related ID sai / body ngắn / ký tự lạ; `path.js` question ID không tồn tại. Theo AGENTS.md quy tắc 3 không được sửa file của task khác, nên không thể khắc phục để validate in OK. Các lỗi trên không liên quan nội dung T2999R.

Status: DONE

- 2026-12-02T22:37 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
