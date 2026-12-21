# T4220R — Fact-check nội dung mới của T4220

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4220 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Sửa 1 lỗi kỹ thuật trong nội dung mới của T4220 (câu spring-175, phần "Trả lời mẫu khi phỏng vấn" mới thêm): HTTP interface client của Spring Boot 4 / Spring Framework 7 dùng RestClient dưới hệ thống, ném {{RestClientResponseException}} cho lỗi 4xx/5xx, không phải {{HttpClientErrorException}}/{{HttpServerErrorException}} (của RestTemplate). Đã đổi thành {{RestClientResponseException}}. 2 câu mới còn lại (spring-174 null-safety/JSpecify, spring-176 migration RestTemplate→HTTP interface client) không có lỗi kiến thức, giữ nguyên.
node scripts/validate.js → OK; node scripts/check-owned.js → OK.
