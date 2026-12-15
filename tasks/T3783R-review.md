# T3783R — Fact-check nội dung mới của T3783

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3783 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check batch T3783 (qz-ai-091..qz-ai-100, appended to js/data/quiz-ops.js): không có lỗi kiến thức. Mỗi câu đã xem lại cơ chế (chunking có cấu trúc, contextual retrieval, khử trùng/MMR, xung đột kiến thức, presence_penalty, ngân sách ngữ cảnh, exfiltration qua ảnh, chọn tool, nhãn đánh giá/tập vàng, recall HNSW vs brute-force) — đáp án và lý do phương án sai đều đúng kỹ thuật, markup hợp lệ (không backtick, không ${, (Chọn 2) ở câu multi), không chữ nước ngoài lạ. node --check, node scripts/validate.js → OK, check-owned: OK.