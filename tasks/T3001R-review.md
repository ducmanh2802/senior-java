# T3001R — Fact-check nội dung mới của T3001

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3001 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã sửa nội dung mới (db-073, db-074, db-075) trong js/data/q-spring-data.js:
- db-073: Lua GEOSEARCH dùng biến thô lng/lat/radius (nil tại runtime) -> sua thanh ARGV[2]/ARGV[3]/ARGV[4] khop args truyen vao. connection.setEx(..., "1") truyen String thay byte[] -> "1".getBytes().
- db-075: ky tu backtick trong template literal loi Unexpected identifier (advisory_lock_fn x3, SELECT ... FOR UPDATE SKIP LOCKED, SessionRepository, SPRING_SESSION, 2 lenh tc) -> doi thanh markup {{...}}.
- node --check js/data/q-spring-data.js -> OK; validate.js khong bao loi nao cho q-spring-data.js.

validate.js khong the in OK toan bo do loi truoc do trong file KHONG so huu (q-devops.js loi cu phap, lessons-*.js, bugs.js, path.js) — theo AGENTS.md quy tac 3 khong sua file khac. index-light.js cu vi build-light-index.js throw o q-devops.js truoc khi ghi.
