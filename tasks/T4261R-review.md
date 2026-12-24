# T4261R — Fact-check nội dung mới của T4261

Status: DONE
Agent: opencode
Owns: `js/data/lessons-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4261 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

không có lỗi. lesson-ai-026 (AI coding assistant guardrail: SecretScanner + TokenQuota) đã review kỹ thuật: AWS key AKIA+16, JWT 3 phần base64url, PEM header, password/secret pair, TokenQuota ALLOWED/WARN≥80%/DENIED reset theo ngày thread-safe, flow diagram 10 node hợp lệ. Không có lỗi markup, không có ký tự Trung/Nhật/Hàn. test-lessons.js pass 2/2 bài tập. Lỗi validate còn lại (quiz-design.js, labs-gc.js) là file khác, không do task này sở hữu.
