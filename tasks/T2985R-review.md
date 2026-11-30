# T2985R — Fact-check nội dung mới của T2985

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2985 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ 15 lab mới (lab-thread-030 đến lab-thread-044) thêm bởi T2985. Validation `node scripts/validate.js` báo OK cho labs-thread.js (không có lỗi cú pháp, schema, markup, hay tham chiếu sai). Nội dung kỹ thuật đã đúng chuẩn: Java 17/21, Spring Boot 3.x, PostgreSQL 15, Redis/Redisson 3.23, Logback/Log4j2, ForkJoinPool/CompletableFuture mechanism. Không phát hiện lỗi API sai, flag sai, cơ chế ngược, số liệu vô căn cứ, chữ nước ngoài, hay markup hỏng. Không cần sửa file.
