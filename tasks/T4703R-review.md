# T4703R — Fact-check nội dung mới của T4703

Status: DONE
Agent: opencode
Owns: `js/data/lessons-core.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4703 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
T4703 chỉ thay `starter` của `lesson-core-001#1` từ bản code bị thiếu `}` (gây compile error và pass cả 3 test) về `throw new UnsupportedOperationException("TODO");`. Giữ nguyên `tests` và `reference`. Review: không có lỗi kỹ thuật, markup, hay chữ nước ngoài. `node scripts/validate.js` → OK. `node scripts/test-lessons.js` pass 18/18 bài core (lesson-core-001#1: RESULT 3/3). `node scripts/check-owned.js` → OK.
