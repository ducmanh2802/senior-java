# T3143R — Fact-check nội dung mới của T3143

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-3.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3143 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Đã review toàn bộ 54 câu mới (qz-ccap-001 → qz-ccap-055) trong `js/data/quiz-cca-3.js` (diff của T3143 chỉ bổ sung field `level`):

- Đáp án/chỉ số đúng; multi: mảng tăng dần, khớp số trong `(Choose 2)`; không field lạ; markup hợp lệ (không backtick, không `${` bên trong template literal).
- Kiến thức Claude API đúng: `system` cho quy tắc ổn định (031), user text là data trong vùng phân tách, không theo lệnh mới nhất (004, 005, 016, 017, 019, 041, 046); `tool_choice: required` + input schema (036); prefill phải kiểm tra model/version, có thể thay bằng structured output (014, 029); stop_sequences tối đa 4 (034); max_tokens là trần output, extended thinking là ngân sách suy luận và tăng độ trễ/chi phí (033, 038, 049, 054); prompt caching TTL + tiền tố phải giống hệt, nội dung động để ngoài block cache (047, 048, 053); Message Batches (043), MCP (042), vision (044), rate limit + backoff (045), context window ~200K (040), Claude Code (039).
- Phân bổ level hợp lý (~26% mid / 56% senior / 18% lead, khớp hướng dẫn 25/55/20).

Không sửa nội dung (không có lỗi kỹ thuật, markup, hay chữ nước ngoài lẫn vào cần đổi). `node scripts/validate.js` → OK.
