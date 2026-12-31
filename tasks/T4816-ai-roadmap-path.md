# T4816 — Lộ trình AI cho dev đầy đủ trong window.PATH (path.js)

Status: DONE
Agent: kilo
Owns: `js/data/path.js`
After: T4815

Người dùng (2026-12-31): "bổ sung lộ trình học AI cho đầy đủ trên web". Hiện PATH chỉ có 2 chặng AI: `path-23` (9 bài) và `path-24` (dồn 35 bài: ai-007..024 + claude-004..020). Sau T4812–T4815, track ai có thêm 8 bài (lesson-ai-027..034, kiểm lại id thật trong `js/data/lessons-ai.js`).

Việc cần làm: tách phần AI thành **5 chặng** có thứ tự rõ, mỗi chặng 5–9 bài, đọc phần đầu `js/data/path.js` (schema Stage) và phần `// ---- path` trong `scripts/validate.js` trước:
1. **Nền tảng LLM & prompt** — bài nền tảng (T4812), prompt/workflow (T4813), lesson-ai-001, 006, claude-002/003…
2. **RAG** — lesson-ai-003, 005, 009, 014, 016–020…
3. **Agent, tool & MCP** — lesson-ai-007, 008, 011, 012, 023, 024, claude-001, 004–009, workflow patterns…
4. **Spring AI & dự án** — bài Spring AI/LangChain4j (T4814), lesson-ai-015..018 (dự án RAG Spring Boot)…
5. **Production: eval, bảo mật, observability, chi phí, AI coding assistant** — lesson-ai-010, 013, 021, 022, 025, 026, bài T4815, claude-010..020…
(Phân bổ cụ thể do bạn quyết sau khi đọc tiêu đề; mỗi bài chỉ xuất hiện **một lần** trong PATH.)

Ràng buộc:
- **Giữ nguyên id `path-23` và `path-24`** (người dùng đã có tiến độ, chặng sau `requires` chúng): dùng lại 2 id này cho 2 chặng đầu, 3 chặng còn lại lấy id mới tiếp sau id lớn nhất hiện có (`path-29` → `path-30`, `path-31`, `path-32`). Sửa `order`/`requires`/`weeks` cho chuỗi liền mạch; chặng nào đang `requires: ['path-24']` thì trỏ sang chặng AI cuối.
- `questions` 4–8 id câu chốt chặng có thật (`q-ai.js`, `q-claude.js`), `quizTopics: ['ai']` hoặc `['ai','claude']`.
- `reads` 2–4 mỗi chặng: **khoá học/tài liệu thật**, link https chắc chắn tồn tại, ví dụ Anthropic Academy (https://anthropic.skilljar.com/), DeepLearning.AI short courses (https://www.deeplearning.ai/short-courses/), Hugging Face LLM Course (https://huggingface.co/learn/llm-course) và Agents Course (https://huggingface.co/learn/agents-course), Spring AI reference (https://docs.spring.io/spring-ai/reference/), LangChain4j (https://docs.langchain4j.dev/), OWASP Top 10 for LLM Applications, Building effective agents (Anthropic). `videos` 2–4 mỗi chặng, **id phải có trong `scripts/videos-verified.js`** (không có thì dùng ít video hơn, không đoán id).
- `goal` tiếng Việt có dấu, nói rõ học xong làm được gì.

Nghiệm thu: `node --check js/data/path.js`; `node scripts/check-path-media.js` không lỗi; `node scripts/validate.js` → `OK — không có lỗi.` (không có lesson lặp trong PATH, requires hợp lệ); `node scripts/check-owned.js tasks/T4816-ai-roadmap-path.md` → `check-owned: OK`. KHÔNG commit. Xong: `Status: DONE`, Notes ghi bảng chặng → bài.

## Notes

Bảng chặng → bài:
- path-23 (Nền tảng LLM & prompt): lesson-ai-001, 006, 027, 028, 029, 030, claude-002, 003
- path-24 (RAG từ gốc): lesson-ai-003, 005, 009, 014, 019, 020
- path-30 (Agent, tool & MCP): lesson-ai-007, 008, 011, 012, 023, 024, claude-001, 004, 005
- path-31 (Spring AI & dự án RAG): lesson-ai-015, 016, 017, 018, 031, 032
- path-32 (Production, bảo mật & observability): lesson-ai-010, 013, 021, 022, 025, 026, 033, 034, claude-010
- path-25..29: order/weeks dời +6 (requires path-24 → path-32).
Reviewed-by: opencode (T4816R)
