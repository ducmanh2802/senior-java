# T4815 — 2 bài học (ai) vào lessons-ai.js: bảo mật LLM (OWASP) + observability/LLMOps

Status: DONE
Agent: claude
Owns: `js/data/lessons-ai.js`
After: T4814

Thuộc đợt **"Lộ trình AI cho dev đầy đủ"** (người dùng 2026-12-31). Thêm **2 bài học mới** (track `ai`, id/order nối tiếp bài cuối, hiện tới lesson-ai-026). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và **toàn bộ tiêu đề track ai + claude** (`lessons-ai.js`, `lessons-claude.js`) để không trùng: đã có gọi LLM API/retry/circuit breaker, PII masking, RAG từ gốc (chunk, cosine, top-k, BM25+RRF, MMR, pgvector/HNSW, recall@k), agent loop, tool design, memory, MCP, eval set, streaming SSE, TTFT, human-in-the-loop, structured output, prompt caching/Batch API, Claude Code.

**Bài 1 — Bảo mật ứng dụng LLM theo OWASP Top 10 for LLM Applications 2025** (https://genai.owasp.org/llm-top-10/ — kiểm link; nếu không chắc thì dùng trang owasp.org của dự án): prompt injection trực tiếp/gián tiếp (qua tài liệu RAG, email, web), sensitive information disclosure, improper output handling, excessive agency, system prompt leakage, vector/embedding weaknesses, unbounded consumption; biện pháp theo lớp (least privilege cho tool, allowlist, xác nhận người dùng, lọc output trước khi render/thực thi). Bài tập gợi ý: guard cho tool call (allowlist + kiểm tham số + chặn hành động ghi khi nguồn là nội dung không tin cậy), test các kịch bản injection.
**Bài 2 — Observability và LLMOps:** trace từng lần gọi model (span, token in/out, model, độ trễ, chi phí) theo OpenTelemetry GenAI semantic conventions (chỉ nêu thuộc tính chắc chắn có, ví dụ gen_ai.usage.input_tokens; không chắc thì viết ở mức nguyên lý), dashboard chi phí theo tính năng/người dùng, LLM-as-judge (thiên lệch, hiệu chỉnh bằng nhãn người), online eval và A/B prompt, model routing/fallback để giảm chi phí. Bài tập gợi ý: gom span thành báo cáo chi phí p50/p95 độ trễ theo tính năng, phát hiện prompt version làm tăng chi phí.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm mô phỏng cơ chế (chỉ JDK chuẩn, Java 17, không class public ngoài Main, model/LLM là fake deterministic), tests ≥ 3 case, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check (đáp án rải đều vị trí); related là id câu hỏi có thật (`q-ai.js`, `q-claude.js`). Có `refs` (≤ 5, mục 13) tới tài liệu chính thức; **chỉ dùng link chắc chắn tồn tại**, kiểm bằng `node scripts/check-links.mjs js/data/lessons-ai.js` nếu được.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Reviewed-by: claude (writer + adversarial fact-check subagent + integrator check), 2027-01-01. lesson-ai-033 Bảo mật ứng dụng LLM theo OWASP Top 10 for LLM Apps 2025 (injection trực tiếp/gián tiếp, excessive agency, output handling…; bài tập ToolGuard allowlist + tham số + chặn ghi khi nguồn không tin cậy); lesson-ai-034 Observability & LLMOps (OTel GenAI semconv, error.type, chi phí theo tính năng/prompt version, LLM-as-judge, p50/p95). Review sửa 7 điểm (lọc tag lồng nhau, binder JSON và field lạ, endsWith domain, thứ tự đối số lạ, số % 58).
