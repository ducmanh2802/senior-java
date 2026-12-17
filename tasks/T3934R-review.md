# T3934R — Fact-check nội dung mới của T3934

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3934 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- devops-287: sửa lỗi YAML key trùng `cache:` trong bước `actions/setup-java@v4` (cache: maven và cache: gradle bị đè lặng) → tách thành 2 bước, mỗi bước 1 cache.
- devops-287: sai cờ Maven `-am` (also-make = build các module bên TRÊN, dependencies của module đã đổi) được mô tả là build downstream dependents → đổi thành `-amd` (also-make-dependents) tại 6 chỗ: lệnh `mvn dependency:tree`, chú thích `{{-amd}}`, lỗi hay gặp #2, cách xử lý mẫu, trả lời miệng 1 phút, senior tip.
- devops-289: xoá dấu `.` thừa trước từ "alert" trong định nghĩa thuật ngữ "Multi-window multi-burn-rate".
- devops-288: không có lỗi kỹ thuật.