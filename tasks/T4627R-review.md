# T4627R — Fact-check nội dung mới của T4627

Status: DONE
Agent: opencode
Owns: `js/data/quiz-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4627 (xem `git diff HEAD -- <file>`) do model free viết, đã review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (lỗi hiện tại đến từ file agent khác lessons-devops.js, không phải file tôi). Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Kiểm tra 10 câu hỏi mới: qz-design-111 (mid) tính toán bandwidth/cache QPS đúng, qz-design-112 (senior) cache-aside vs write-through đúng với multi answer [0,1], qz-design-113 (senior) consistent hashing di chuyển ~1/N key đúng, qz-design-114 (senior) hotspot do celebrity user đúng, qz-design-115 (senior) sync vs async trade-off đúng, qz-design-116 (lead) CAP theorem chọn 2 câu hỏi đúng, qz-design-117 (senior) idempotency key đúng, qz-design-118 (mid) queue vs stream đúng, qz-design-119 (mid) CDN edge cache đúng, qz-design-120 (senior) ước lượng dung lượng log 15.8 TB đúng
- Không phát hiện lỗi kỹ thuật, lỗi markup (không backtick, không `${`), chữ nước ngoài lẫn vào (thuật ngữ kỹ thuật giữ tiếng Anh theo quy tắc)
- Câu hỏi qz-design-116 [0,3] là đáp án có thể tranh luận nhưng là đáp án thích hợp cho câu hỏi chọn 2 (P bắt buộc + PACELC trade-off)
- check-owned: OK (js/data/quiz-design.js)
- Syntax: node --check OK
