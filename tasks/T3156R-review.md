# T3156R — Fact-check nội dung mới của T3156

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3156 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ `js/data/quiz-java.js` (3108 câu hỏi tổng, bao gồm các câu mới từ T3156). Validation pass: `OK — không có lỗi.`

**Không tìm thấy lỗi kỹ thuật** (API sai, flag sai, cơ chế sai, số liệu vô căn cứ, markup hỏng). Tất cả câu hỏi mới đều đúng chuẩn Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x.

**Ghi chú về trùng lặp tiềm năng** (không xoá theo quy tắc, chỉ báo cho integrator):
- `qz-concurrency-071` gần trùng `qz-concurrency-059` (cùng kịch bản Thread A/B deadlock, cùng đáp án).
- `qz-concurrency-074`, `qz-concurrency-075`, `qz-concurrency-085` cùng chủ đề `execute` vs `submit`.
- `qz-concurrency-068` và `qz-concurrency-088` cùng chủ đề CPU-bound thread pool sizing.
- `qz-core-085` trùng `qz-core-055` (string literal `==`).
- `qz-core-086` trùng `qz-core-055` (Integer cache).
- `qz-core-094` trùng `qz-core-060` (pass-by-value).

Các bản trùng đều đúng kỹ thuật; integrator cân nhắc deduplicate khi merge.
