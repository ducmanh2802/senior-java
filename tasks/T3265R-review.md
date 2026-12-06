# T3265R — Fact-check nội dung mới của T3265

Status: DONE
Agent: opencode
Owns: `js/data/quiz-claude.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3265 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Validation pass. Các khái niệm kỹ thuật (stateless Messages API, max_tokens output ceiling, 529/429 handling, prompt caching prefix-based, Message Batches async 50% discount, streaming content_block_delta, context window management, token counting endpoint, json_schema outputs, thinking/effort control, image/PDF blocks, tool use patterns, model selection, pricing tiers, cache behavior) đều đúng và nhất quán. Markup tuân thủ chuẩn ({{code}}, ~~~json, **bold**, ###). Không có schema violation.
