# T4604 — 10 câu trắc nghiệm (ai) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T4265

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `ai`; id `qz-ai-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-ai-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: RAG pipeline (chunking, embedding, top-k, rerank), hallucination và cách giảm, temperature, context window và chi phí token, prompt injection, tool calling, đánh giá LLM, vector index HNSW trade-off. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-ai đã có.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
Đã thêm 10 câu qz-ai-126..135 vào `js/data/quiz-ops.js` (topic ai, sau qz-ai-125). Góc chọn:
- 126: chunking overlap vs cấu trúc (senior)
- 127: recall@k không đo thứ hạng, rerank cải thiện chất lượng/end-to-end (multi, senior)
- 128: hallucination cấp khẳng định, NLI/LLM judge + abstention + sửa retrieval (senior)
- 129: tokenizer/đếm token, không dùng 4 ký tự hay 1 từ (mid)
- 130: ngân sách context, ưu tiên cắt/gộp và dự phòng output (mid)
- 131: prompt injection qua email + least privilege/authorization/human confirmation (multi, senior)
- 132: tool calls phụ thuộc vs độc lập, không mặc định song song (lead)
- 133: eval 50 câu, nhiễu/statistical noise, per-question/category, bộ eval version/hold-out (multi, senior)
- 134: HNSW memory/parameters, so sánh brute-force, nén vector và đo lại (lead)
- 135: temperature vs top_p, greedy khi T=0, không đảm bảo tuyệt đối (mid)
Kiểm tra: `node --check js/data/quiz-ops.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T4604-auto-quiz-ai.md` → `check-owned: OK`. Không commit/push.
Reviewed-by: kilo (T4604R)
