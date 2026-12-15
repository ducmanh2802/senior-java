# T3783 — 10 câu trắc nghiệm (ai) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3772

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `ai`; id `qz-ai-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-ai-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: RAG pipeline (chunking, embedding, top-k, rerank), hallucination và cách giảm, temperature, context window và chi phí token, prompt injection, tool calling, đánh giá LLM, vector index HNSW trade-off. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-ai đã có.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Đã thêm 10 câu trắc nghiệm topic `ai`, id `qz-ai-091`..`qz-ai-100` (nối tiếp số lớn nhất toàn cục qz-ai-090 trong mọi file `js/data/quiz*.js`) vào cuối `js/data/quiz-ops.js`, trước dòng `);` cuối file. Đếm trước/sau: số mục `qz-ai-` trong file 60 → 70, tổng số câu quiz 361 → 371, không mất mục nào, không trùng id.
- Phân bố: level senior 6 / mid 2 (095, 100) / lead 2 (094, 099); `multi: true` 3 câu (093, 095, 098); vị trí đáp án đúng của câu đơn rải đều 0/1/2/3 (091=2, 092=0, 094=1, 096=3, 097=2, 099=3, 100=1).
- Các góc đã chọn để không trùng với qz-ai-001..090 đã có (vòng 9 đã bão hoà các ý cơ bản): 091 cắt chunk theo cấu trúc (không cắt ngang bảng, lặp hàng tiêu đề); 092 chunk thiếu ngữ cảnh tự thân + gắn ngữ cảnh đoạn cha trước khi embed; 093 top-k thiếu đa dạng → khử trùng + MMR; 094 xung đột kiến thức tham số vs tài liệu mới (knowledge conflict); 095 lặp từ → presence_penalty và nguyên tắc chỉnh một cơ chế sampling; 096 đóng gói prompt theo ngân sách token có thứ tự ưu tiên (chừa chỗ output, cắt lịch sử cũ nhất); 097 đánh cắp dữ liệu qua thẻ ảnh markdown trong câu trả lời + chặn ở tầng hiển thị/CSP; 098 nhầm lẫn chọn tool tương tự → thu hẹp tập tool theo bước + mô tả phân biệt khi dùng/không dùng; 099 nhãn retrieval không đầy đủ (một đoạn chuẩn duy nhất) → pooling + gán nhãn nhiều mức liên quan; 100 đo ANN recall của HNSW so với brute-force (phân biệt với tỉ lệ trả lời đúng).
- Không dùng các chủ đề đã bão hoà trong danh sách cấm của task.
- Đã chạy: `node --check js/data/quiz-ops.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo còn lại là cảnh báo cũ không liên quan file này); `node scripts/check-owned.js tasks/T3783-auto-quiz-ai.md` → `check-owned: OK`. Không commit.
- Chỉ sửa `js/data/quiz-ops.js` (file sở hữu; `js/data/index-light.js` được sinh lại theo đúng lệnh nghiệm thu của task) và file task này.
Reviewed-by: kilo (T3783R)
