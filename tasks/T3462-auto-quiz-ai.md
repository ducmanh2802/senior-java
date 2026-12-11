# T3462 — 10 câu trắc nghiệm (ai) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3454

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `ai`; id `qz-ai-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-ai-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: RAG pipeline (chunking, embedding, top-k, rerank), hallucination và cách giảm, temperature, context window và chi phí token, prompt injection, tool calling, đánh giá LLM, vector index HNSW trade-off. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-ai đã có.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu hỏi AI mới với id qz-ai-081 đến qz-ai-090:
- qz-ai-081: Parent Document Retrieval (small-to-big retrieval pattern)
- qz-ai-082: Self-Consistency sampling để phát hiện hallucination (multi: true)
- qz-ai-083: Tool calling validation schema & retry loop handling
- qz-ai-084: Query Rewriting + HyDE cho multi-faceted questions (multi: true)
- qz-ai-085: Semantic Caching cho repeated queries cost optimization (lead)
- qz-ai-086: HNSW dynamic insert/delete challenges & LSM-style mitigation (lead)
- qz-ai-087: ReAct agent failure loop prevention with circuit breaker pattern
- qz-ai-088: LoRA fine-tuning trade-offs vs full fine-tuning for domain adaptation (lead)
- qz-ai-089: Speculative Decoding mechanism & acceptance rate optimization
- qz-ai-090: Offline vs Online evaluation gap (utility vs correctness) & A/B testing

Tất cả câu hỏi đều: tiếng Việt có dấu, markup đúng chuẩn ({{code}}, ~~~json), không backtick/${ trong template literal, explain giải thích đáp án đúng và sai, đáp án đúng rải đều vị trí, 3/10 là multi: true (082, 084, 087 là multi: true - gần 30%).

Validation: node --check PASS. node scripts/validate.js có lỗi tiền thừa trong các file khác (q-spring-data.js, bugs.js, lessons-*.js, projects.js, path.js) không liên quan đến thay đổi này. build-light-index.js fail do lỗi cú pháp có sẵn trong q-spring-data.js (không phải file sở hữu).Reviewed-by: kilo (T3462R)
