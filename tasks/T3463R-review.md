# T3463R — Fact-check nội dung mới của T3463

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3463 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 3 câu hỏi mới (scenario-210, scenario-211, scenario-212):
- scenario-210: PITR khôi phục + hợp nhất dữ liệu sau DROP TABLE — cơ chế WAL, sequence reset, business key, bảng ánh xạ id, thứ tự nạp cha-con, setval, xác minh số dòng/tổng tiền đều đúng kỹ thuật PostgreSQL 15.
- scenario-211: CPU spike do HttpClient tạo mới mỗi request gây TLS handshake lặp — HttpClient Java 11+ thiết kế dùng chung, async-profiler/JFR chỉ đúng họ sun.security.ssl, singleton client là sửa đúng.
- scenario-212: Webhook trùng do gateway retry policy GET áp nhầm cho POST — khoảng cách 120ms đặc trưng retry ngay lập tức, access log gateway attempt_count=3, tắt retry route webhook ở gateway, publisher làm lớp retry duy nhất có backoff, ngân sách retry tính tích các tầng.
Không phát hiện lỗi kỹ thuật, markup, hay thuật ngữ sai. Validate OK.
