# T4814 — 2 bài học (ai) vào lessons-ai.js: Spring AI + LangChain4j

Status: DONE
Agent: claude
Owns: `js/data/lessons-ai.js`
After: T4813

Thuộc đợt **"Lộ trình AI cho dev đầy đủ"** (người dùng 2026-12-31). Thêm **2 bài học mới** (track `ai`, id/order nối tiếp bài cuối, hiện tới lesson-ai-026). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và **toàn bộ tiêu đề track ai + claude** (`lessons-ai.js`, `lessons-claude.js`) để không trùng: đã có gọi LLM API/retry/circuit breaker, PII masking, RAG từ gốc (chunk, cosine, top-k, BM25+RRF, MMR, pgvector/HNSW, recall@k), agent loop, tool design, memory, MCP, eval set, streaming SSE, TTFT, human-in-the-loop, structured output, prompt caching/Batch API, Claude Code.

**Bài 1 — Spring AI thực chiến** (Spring AI 1.x trên Spring Boot 3.x; đối chiếu https://docs.spring.io/spring-ai/reference/ , không bịa API, ghi rõ phiên bản): ChatClient fluent API, Advisors (chat memory, RAG advisor) như một chuỗi interceptor, tool calling bằng @Tool, VectorStore abstraction, structured output vào record, cấu hình model qua properties, MCP client/server starter ở mức tổng quan. Bài tập gợi ý (Java thuần, mô phỏng cơ chế): tự viết chuỗi advisor around-call (thứ tự, sửa request/response, advisor memory thêm lịch sử).
**Bài 2 — LangChain4j AI Services và so sánh với Spring AI** (đối chiếu https://docs.langchain4j.dev/ ): interface khai báo + proxy sinh implementation, @SystemMessage/@UserMessage, memory theo user, tool, RAG; bảng so sánh khi nào chọn cái nào trong dự án Spring Boot. Bài tập gợi ý: dùng java.lang.reflect.Proxy tự cài 'AI Service' nhỏ: đọc annotation trên method, dựng prompt từ template + tham số, gọi model giả.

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
- Reviewed-by: claude (writer + adversarial fact-check subagent + integrator check), 2027-01-01. lesson-ai-031 Spring AI thực chiến (ChatClient, chuỗi Advisor + thứ tự mặc định memory/RAG, @Tool, VectorStore, structured output, MCP starter; ghi rõ 1.0/1.1/2.0 khác nhau, internalToolExecutionEnabled bị bỏ ở 2.0, Streamable HTTP từ 1.1); lesson-ai-032 LangChain4j AI Services vs Spring AI (proxy, @SystemMessage/@UserMessage, memory lưu trước khi gọi model, bẫy @AiService autowiring; bài tập java.lang.reflect.Proxy). Review sửa 11 điểm (phiên bản, số liệu sự cố, test bắt lỗi field index).
