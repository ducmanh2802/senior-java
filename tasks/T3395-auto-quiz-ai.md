# T3395 — 10 câu trắc nghiệm (ai) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3368

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `ai`; id `qz-ai-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-ai-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: RAG pipeline (chunking, embedding, top-k, rerank), hallucination và cách giảm, temperature, context window và chi phí token, prompt injection, tool calling, đánh giá LLM, vector index HNSW trade-off. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-ai đã có.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã thêm 10 câu trắc nghiệm topic ai vào js/data/quiz-ops.js: qz-ai-071 (top-k/rerank RAG, mid), qz-ai-072 (hallucination/kiến thức tham số, senior), qz-ai-073 multi (context window & chi phí token, senior), qz-ai-074 (prompt injection gián tiếp qua email, mid), qz-ai-075 (tool calling validate tham số, senior), qz-ai-076 multi (đánh giá LLM/golden set/LLM-as-judge, lead), qz-ai-077 (HNSW efSearch trade-off, senior), qz-ai-078 (lost in the middle, senior), qz-ai-079 (temperature theo nhiệm vụ, mid), qz-ai-080 multi (prompt caching/prefix cache, lead). Đáp án đơn rải đều vị trí 0-3; 3 câu multi (Chọn 2). Không sửa file khác. build-light-index.js chạy OK (index-light.js mới); validate không báo lỗi nào từ quiz-ops.js (lỗi còn lại ở q-java.js là của agent khác, trước khi tôi nhận task).
Reviewed-by: kilo (T3395R)
