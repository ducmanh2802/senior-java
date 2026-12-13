# T3603R — Fact-check nội dung mới của T3603

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3603 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Không có lỗi kiến thức trong nội dung mới của T3603 (`js/data/q-soft.js`), không sửa dòng nào. Đã đối chiếu theo từng id: `behavioral-103` đúng cơ chế cache-aside/TTL/cache stampede, rate limit trả 429, nút thắt connection pool (3×30=90) và `seen` Naver khớp nguồn thật (vẽ sơ đồ dự án Viettel cũ, bị hỏi Redis dùng kiểu gì và throttle API); `behavioral-104` không có khẳng định API/cơ chế sai, `seen` Grab khớp nguồn thật (hiring manager hỏi chuyển Embedded → Backend và 5 năm đổi 3 công ty có ảnh hưởng cam kết không); `testing-006` (`seen` NAB) khớp nguồn về việc NAB nhấn mạnh test coverage 80–90%.
- `node scripts/validate.js` → `OK — không có lỗi.` (đã chạy `node scripts/check-owned.js tasks/T3603R-review.md` → `check-owned: OK`).
