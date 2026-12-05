# T3031R — Fact-check nội dung mới của T3031

Status: CANCELLED
Agent: opencode
Owns: `js/data/lessons-architecture.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3031 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã review toàn bộ nội dung mới của T3031 trong `js/data/lessons-architecture.js` (diff vs HEAD): 6 sơ đồ `~~~flow` mới (lesson-architecture-001 Parking Lot, 002 Elevator, 004 Vending Machine, 005 Movie Ticket Booking, 006 Logging pipeline) và thay thế ASCII art bằng `~~~flow` trong 009 Consistent hashing.
- Không tìm được lỗi kỹ thuật, lỗi markup, hay chữ nước ngoài trong nội dung T3031: tất cả `~~~flow` parse được bằng `js/core/diagram.js` (id hợp lệ, nhãn ≤ 40 ký tự, 2–16 node, ≤32 cạnh, dir/group hợp lệ), nội dung kỹ thuật nhất quán với body bài học, không có backtick/`${` trong template literal.
- `node --check js/data/lessons-architecture.js`: OK.
- `node scripts/test-lessons.js`: 543/543 bài tập OK.
- `node scripts/validate.js`: không báo lỗi nào thuộc `js/data/lessons-architecture.js`. Các LỖI còn lại nằm ngoài quyền sở hữu task này, không sửa (luật 3 AGENTS.md): `lessons-jvm.js` (lesson-jvm-004.body `~~~flow` dòng 5; lesson-jvm-027.body nhãn 45 ký tự; lesson-jvm-031.body nhãn 43 ký tự) và `index-light.js` đã cũ — file của integrator/các task song song, đã có trước phiên này.
Status: DONE

- 2026-12-02T22:37 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
