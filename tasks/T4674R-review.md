# T4674R — Fact-check nội dung mới của T4674

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4674 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- concurrency-006: trùng id (4 lần) — giữ 1 bản, xóa bản trùng
- concurrency-007: trùng id (3 lần) — giữ 1 bản, xóa bản trùng
- concurrency-134, concurrency-135: id không tăng dần (model free đánh số nhầm từ concurrency-006, concurrency-011) — trả về concurrency-006, concurrency-007
- concurrency-008..concurrency-132: model free xóa toàn bộ, làm lỗi tham chiếu trong bugs.js, lessons-concurrency.js, lessons-modern.js — khôi phục từ HEAD
- Nội dung kỹ thuật (q, a, follow, tags, refs) của concurrency-001..005 đã kiểm tra: đúng kiến thức, không lỗi API/flag, không markup lỗi, không chữ nước ngoài. Chỉ là đáp án ngắn (cảnh báo, không lỗi).
