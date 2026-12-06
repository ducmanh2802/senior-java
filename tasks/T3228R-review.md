# T3228R — Fact-check nội dung mới của T3228

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3228 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức (toàn bộ nội dung kỹ thuật đã đối chiếu với docs Anthropic thực tế: model Claude 5.x có thật, `output_config.effort` là tham số thật, `thinking` adaptive mặc định trên Opus 5.5/Sonnet 5.5, `enabled`+`budget_tokens` và `disabled` trả 400 trên Opus 5.5, `tool_choice` any/tool trả 400 → dùng `auto` + `"strict": true`, `temperature`/`top_p`/`top_k` trả 400, Message Batches hết hạn sau 24h, stop_reason end_turn/max_tokens/tool_use/stop_sequence, subagent ngữ cảnh kín, MCP client-server/sampling — tất cả đúng).

Lỗi đã sửa (chữ nước ngoài lẫn vào nhãn `**Đáp án đúng:`):
- qz-cca-043: `**Đúng: adaptive thinking + effort.**` → `**Đáp án đúng: A.**`
- qz-cca-045: `**Đúng: điều khiển cách dùng tool.**` → `**Đáp án đúng: B.**`
- qz-cca-055: `**Đúng: hạ effort.**` → `**Đáp án đúng: B.**`
- qz-cca-071: nhãn chứa câu tiếng Anh đầy đủ → `**Đáp án đúng: B.**`
- qz-cca-072: nhãn chứa câu tiếng Anh đầy đủ → `**Đáp án đúng: B.**`
- qz-cca-077: nhãn chứa câu tiếng Anh đầy đủ → `**Đáp án đúng: B.**`

`node --check js/data/quiz-cca-1.js` OK; `node scripts/validate.js quiz-cca-1.js` → OK — không có lỗi. Không thêm/xoá mục, không sửa nội dung khác.