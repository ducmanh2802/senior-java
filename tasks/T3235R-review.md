# T3235R — Fact-check nội dung mới của T3235

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-5.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3235 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed toàn bộ 68 câu (qz-ccafive-001 → 068) trong js/data/quiz-cca-5.js (topic claude, Context Management / Tool Design & MCP / Prompt Engineering / Claude Code Configuration).

Không tìm lỗi kiến thức cần sửa:
- Nội dung MCP/Claude API nhất quán với cơ sở đã review của dự án: annotation readOnlyHint/destructiveHint/idempotentHint/openWorldHint (xem projects.js, T2191, T352), MCP initialize handshake trước tools/list, tool_use/tool_result + tool_use_id, is_error, idempotency key, prompt injection/delimiter, structured output qua tool input_schema, hệ thống prompt ưu tiên hơn user text.
- Temperatur-bị-400-trên-mô-hình-Claude-hiện-hành là vị trí đã được thiết lập trong ccap-1/ccap-2 (đã review), giữ nguyên, không chỉnh.
- Không có lỗi markup: không có backtick hay ${ bên trong template literal ({{...}} là markup inline code hợp lệ).
- Không có lỗi schema quiz: mọi multi: true có answer là mảng 2–3 phần tử tăng dần và q có "(Choose 2)"; qz-ccafive-040 đã là câu đơn (answer: 1, không multi: true).

node --check js/data/quiz-cca-5.js → OK.
node scripts/validate.js → không báo lỗi nào cho quiz-cca-5.js. Các LỖI còn lại (lessons-nextjs.js: bài track frontend nằm sai file) là của file không thuộc nhiệm vụ này (untracked, quy tắc 3 AGENTS.md) nên không được động.

Không có lỗi kiến thức → không sửa nội dung, không thêm/xoá mục.
