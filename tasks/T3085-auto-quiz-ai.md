# T3085 — 10 câu trắc nghiệm (ai) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T2999

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `ai`; id `qz-ai-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-ai-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: RAG pipeline (chunking, embedding, top-k, rerank), hallucination và cách giảm, temperature, context window và chi phí token, prompt injection, tool calling, đánh giá LLM, vector index HNSW trade-off. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-ai đã có.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu trắc nghiệm topic `ai` vào `js/data/quiz-ops.js`: qz-ai-061 đến qz-ai-070 (nối tiếp qz-ai-060).
Chủ đề: chunking & overlap (061), top-k chọn k (062), query/document embedding cùng model + prefix (063, multi), giảm hallucination (064), temperature cao (065), context window & chi phí token (066, multi), prompt injection trực tiếp (067), tool calling xử lý lỗi tool (068), LLM-as-judge đánh giá RAG (069, multi), HNSW vs flat cho corpus nhỏ (070).
3/10 là multi: true (063, 066, 069), đáp án đúng rải đều vị trí, explain có Tóm tắt / Cơ chế / Vì sao sai / Senior tip, viết tiếng Việt có dấu, không backtick, không `${}`.
node --check OK; build-light-index sinh lại index-light.js; validate.js không báo lỗi nào về quiz-ops.js (các LỖI còn lại nằm trong q-concurrency-jvm.js, q-spring-data.js — file không sở hữu, không sửa).
Reviewed-by: kilo (T3085R)
