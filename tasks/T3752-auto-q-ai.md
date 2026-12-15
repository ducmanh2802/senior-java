# T3752 — 3 câu hỏi Senior Java (ai) vào q-ai.js

Status: DONE
Agent: kilo
Owns: `js/data/q-ai.js`
After: T3607

Thêm **3 câu hỏi phỏng vấn mới** (topic: ai) vào `js/data/q-ai.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-ai.js`); đọc danh sách để **không trùng ý**.

Chủ đề: đánh giá chất lượng RAG trước khi lên production (bộ câu hỏi vàng, recall@k, faithfulness, LLM-as-judge và cạm bẫy), chống prompt injection qua tài liệu được truy xuất, kiểm soát chi phí LLM theo team (quota, cache, chọn model nhỏ cho tác vụ đơn giản).

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm `ai-181` (senior): rò rỉ bộ đánh giá — câu hỏi vàng lọt vào chỉ mục qua FAQ tự sinh/few-shot, quá khớp khi chỉnh ngưỡng trên tập báo cáo; tách tập phát triển/đóng băng/thăm dò và kiểm tra Jaccard + provenance. Góc chưa có: ai-165 đo theo lát cắt, ai-164 hiệu chỉnh judge, ai-178 ngưỡng từ chối — không trùng các góc này.
- Đã thêm `ai-182` (senior): đầu độc bộ nhớ dài hạn (memory poisoning) — cổng ghi nhớ theo nguồn gốc, cách ly chờ xác nhận, cấm bộ nhớ nâng quyền/người nhận/ngưỡng. Góc chưa có: các câu injection trước (ai-179, ai-162…) tập trung thực thi ngay trong phiên; câu này nhắm ghi nhớ bền qua phiên và provenance.
- Đã thêm `ai-183` (lead): phân bổ chi phí theo bốn rổ (phục vụ/lập chỉ mục/đánh giá/lãng phí), chi phí dùng chung theo cost driver, showback → chargeback, cắt 30% theo trình tự lãng phí → đánh giá → lập chỉ mục. Góc khác ai-163/ai-180 (quota, routing, cache lúc phục vụ): câu này là bài toán phân bổ và cắt giảm khi ngân sách bị siết.
- Đếm trước/sau: 180 → 183 câu trong q-ai.js, không mất mục nào. Đã chạy `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo cũ của file khác), `node scripts/check-owned.js tasks/T3752-auto-q-ai.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3752R)
