# T3000R — Fact-check nội dung mới của T3000

Status: DONE
Agent: opencode
Owns: `js/data/lessons-concurrency.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3000 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-concurrency-019 (line ~6470): Fix chữ Trung Quốc trong option false sharing: "Thread争夺锁导致的上下文切换" → "Thread lock contention gây context switch"
- lesson-concurrency-034 (line ~8657): Fix biến không định nghĩa `all` trong ví dụ body ShutdownOnSuccess — bổ sung `List<Future<Integer>> all = new ArrayList<>();` và `all.add(cs.submit(t))` thay vì `cs.submit(t)`
- validate.js: không có lỗi liên quan lessons-concurrency.js
- test-lessons.js: tất cả 40 bài concurrency pass (7 lỗi chỉ từ lesson-modern-*, lesson-collections-*)
