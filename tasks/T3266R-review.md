# T3266R — Fact-check nội dung mới của T3266

Status: DONE
Agent: opencode
Owns: `js/data/quiz-claude.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3266 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa các lỗi kiến thức sau trong js/data/quiz-claude.js:

1. **qz-claude-038**: Sửa khuyến nghị forced tool use (`tool_choice: {type: "tool"}`) trả 400 trên Opus 5.5/Sonnet 5.5/Fable 5.2. Đổi đáp án đúng thành `tool_choice: "auto" + strict: true + hướng dẫn rõ trong prompt`. Cập nhật câu hỏi và options cho phù hợp.

2. **qz-claude-041**: Sửa khuyến nghị dùng tool + forced tool_choice cho structured output. Đổi đáp án đúng thành `output_config.format với type json_schema` (cách hiện đại, ổn định, không cần tool). Cập nhật options và explain.

3. **qz-claude-049**: Sửa tương tự, khuyến nghị `tool_choice auto + strict: true` thay vì forced tool_choice cho extraction.

4. **qz-claude-053, qz-claude-054**: Khôi phục 2 câu hỏi gốc bị T3266 ghi đè nhầm thành duplicate:
   - 053: "[Tools] Code execution tool cho phép gì?" (đáp án: sandbox của Anthropic)
   - 054: "[Tools] Dùng MCP connector trong Messages API, ngoài mcp_servers bạn còn phải khai báo gì?" (đáp án: mcp_toolset + beta header)

Validate: `node scripts/validate.js` → OK (claude topic không lỗi). Các lỗi validate khác (q-frontend.js, path.js, index-light.js) thuộc file khác, không trong quyền sở hữu task này.
