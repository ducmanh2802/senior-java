# T3850 — 3 câu hỏi Senior Java (ai) vào q-ai.js

Status: DONE
Agent: kilo
Owns: `js/data/q-ai.js`
After: T3752

Thêm **3 câu hỏi phỏng vấn mới** (topic: ai) vào `js/data/q-ai.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-ai.js`); đọc danh sách để **không trùng ý**.

Chủ đề: đánh giá chất lượng RAG trước khi lên production (bộ câu hỏi vàng, recall@k, faithfulness, LLM-as-judge và cạm bẫy), chống prompt injection qua tài liệu được truy xuất, kiểm soát chi phí LLM theo team (quota, cache, chọn model nhỏ cho tác vụ đơn giản).

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 3 câu vào `js/data/q-ai.js` (id nối tiếp sau ai-183): **ai-184** (senior) cổng phát hành RAG bằng so sánh paired trên golden set nhỏ, phễu đánh giá rẻ→đắt và hiệu chỉnh LLM-as-judge (thiên lệch vị trí, tự ưu ái) trước khi kết luận bản mới tốt hơn; **ai-185** (senior) chống prompt injection qua tài liệu được truy xuất ở khâu nạp — quét lớp chữ PDF tàng hình (chữ trắng trên nền trắng, ký tự vô hình Unicode), đối chiếu ảnh OCR, cách ly có truy vết và nhãn mức tin cậy theo nguồn; **ai-186** (lead) kiểm soát chi phí LLM theo team bằng ngân sách theo từng request tại gateway (ước lượng giữ chỗ → đối soát số dùng thật) và thang suy giảm 70%/90%/100% thay cho quota tháng chung chung.
- Chọn các góc trên vì các ý tổng quát đã có ở ai-178/ai-181 (slices, abstention, leakage), ai-179/ai-182 (reader/writer, memory poisoning) và ai-180/ai-183 (quota/cache/router, chargeback bốn rổ) — đã đọc và tránh trùng, không viết thêm về các chủ đề đã bão hoà trong task.
- Đã chạy: `node --check js/data/q-ai.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo sẵn có về related/search index cũ và bài học ngoài PATH, không thuộc file sở hữu), `node scripts/check-owned.js tasks/T3850-auto-q-ai.md` → `check-owned: OK`. Không git commit.
Reviewed-by: kilo (T3850R)
