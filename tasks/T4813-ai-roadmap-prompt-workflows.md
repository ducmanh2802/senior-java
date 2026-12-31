# T4813 — 2 bài học (ai) vào lessons-ai.js: prompt engineering có hệ thống + workflow patterns

Status: DONE
Agent: claude
Owns: `js/data/lessons-ai.js`
After: T4812

Thuộc đợt **"Lộ trình AI cho dev đầy đủ"** (người dùng 2026-12-31). Thêm **2 bài học mới** (track `ai`, id/order nối tiếp bài cuối, hiện tới lesson-ai-026). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và **toàn bộ tiêu đề track ai + claude** (`lessons-ai.js`, `lessons-claude.js`) để không trùng: đã có gọi LLM API/retry/circuit breaker, PII masking, RAG từ gốc (chunk, cosine, top-k, BM25+RRF, MMR, pgvector/HNSW, recall@k), agent loop, tool design, memory, MCP, eval set, streaming SSE, TTFT, human-in-the-loop, structured output, prompt caching/Batch API, Claude Code.

**Bài 1 — Prompt engineering có hệ thống:** system prompt vs user prompt, phân tách bằng thẻ/delimiter, few-shot chọn ví dụ thế nào, yêu cầu suy luận từng bước (và khi nào không cần), prompt template có version trong code (lưu ở đâu, review như code, gắn version vào log), chống prompt mơ hồ. Bài tập gợi ý: PromptTemplate có biến bắt buộc, escape nội dung người dùng trong delimiter, chọn k ví dụ few-shot giống nhất (deterministic).
**Bài 2 — Workflow hay agent: 5 pattern** theo bài "Building effective agents" của Anthropic (https://www.anthropic.com/engineering/building-effective-agents): prompt chaining, routing, parallelization (sectioning/voting), orchestrator-workers, evaluator-optimizer; khi nào workflow cố định tốt hơn agent tự quyết; chi phí/độ trễ từng pattern. Bài tập gợi ý: cài router + chain + voting với model giả trả lời theo kịch bản, test đếm số lần gọi model.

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
- Reviewed-by: claude (writer + adversarial fact-check subagent + integrator check), 2027-01-01. lesson-ai-029 Prompt engineering có hệ thống (system vs user, delimiter + escape, dynamic few-shot Jaccard, template có version + hash trong log, eval gate CI; bài tập PromptTemplate 11 test, FewShot 10 test); lesson-ai-030 Workflow hay agent: 5 pattern theo Building effective agents (routing, chaining có gate, voting song song với CyclicBarrier, orchestrator-workers, evaluator-optimizer; bài tập 11 + 7 test). Review sửa: test vote chặn đếm chuỗi rỗng/null, tên test bỏ dấu ':', phương án nhiễu check không còn lộ đáp án theo độ dài, ví dụ escape </ticket>, ghi chú prompt caching.
