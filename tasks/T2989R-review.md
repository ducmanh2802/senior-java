# T2989R — Fact-check nội dung mới của T2989

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2989 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- frontend-038: `~~~seq` diagram dịch sang tiếng Việt (title/actors/steps), theo quy ước nội dung bằng tiếng Việt của repo (xem lessons-core.js:1264); comment trong ví dụ code cũng dịch sang tiếng Việt.
- frontend-040: bảng trade-off validate viết sai "Chỉ chạy khi cuộn" cho validate chéo trường (scroll không liên quan) → sửa thành "Chỉ chạy khi một trong các trường liên quan đổi".
- Không có lỗi kiến thức khác (Bean Validation @AssertTrue/@Valid, Pinia props/emit, virtual scroll theo id đều đúng). validate.js → OK.