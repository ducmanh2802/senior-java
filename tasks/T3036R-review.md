# T3036R — Fact-check nội dung mới của T3036

Status: DONE
Agent: opencode
Owns: `js/data/lessons-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3036 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 13 bài học mới (lesson-ai-012 đến lesson-ai-024) được thêm bởi T3036:
- lesson-ai-012: Chat model & token budget
- lesson-ai-013: Prompt template & few-shot
- lesson-ai-014: RAG baseline
- lesson-ai-015: RAG nâng cao (hybrid, rerank,hyde)
- lesson-ai-016: Tool calling cơ bản
- lesson-ai-017: Tool calling an toàn (schema, retry, timeout)
- lesson-ai-018: Agent loop cơ bản (ReAct)
- lesson-ai-019: Agent loop nâng cao (planning, reflection)
- lesson-ai-020: Guardrails (input/output)
- lesson-ai-021: Eval (offline/online)
- lesson-ai-022: Prompt injection defense
- lesson-ai-023: Human-in-the-loop (ApprovalQueue)
- lesson-ai-024: Structured output an toàn (extract, parse, validate, retry 1 lần, fallback)

Kết quả:
- `node scripts/validate.js`: Không có lỗi nào trong lessons-ai.js (các lỗi hiển thị thuộc file khác: lessons-concurrency.js, lessons-spring.js - không thuộc phạm vi task này)
- `node scripts/test-lessons.js`: PASS 545/545 exercises (tất cả bài tập AI compile và pass test)

Không phát hiện lỗi kỹ thuật, API sai, markup lỗi, hay chữ nước ngoài lẫn vào trong 13 bài học mới. Không cần sửa đổi.
