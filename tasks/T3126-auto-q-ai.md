# T3126 — 3 câu hỏi Senior Java (ai) vào q-ai.js

Status: DONE
Agent: kilo
Owns: `js/data/q-ai.js`
After: T3080

Thêm **3 câu hỏi phỏng vấn mới** (topic: ai) vào `js/data/q-ai.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-ai.js`); đọc danh sách để **không trùng ý**.

Chủ đề: đánh giá chất lượng RAG trước khi lên production (bộ câu hỏi vàng, recall@k, faithfulness, LLM-as-judge và cạm bẫy), chống prompt injection qua tài liệu được truy xuất, kiểm soát chi phí LLM theo team (quota, cache, chọn model nhỏ cho tác vụ đơn giản).

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã xử lý nháp bị gián đoạn trước đó ở cuối js/data/q-ai.js: ai-171–174 viết thiếu dấu (vi phạm quy tắc có dấu), trùng id ai-153/154/155 và có lỗi cú pháp tại template literal (dòng 11954). Đã cắt bỏ phần hỏng (từ sau ai-170), giữ phần tốt ai-001–170, đóng lại mảng bằng `);`.
- Thêm 3 câu mới (id nối tiếp sau id lớn nhất 170): ai-171 (lead) đánh giá chất lượng RAG + golden set + label drift; ai-172 (senior) chống prompt injection qua tài liệu truy xuất (ingest scan, instruction hierarchy, dual-model); ai-173 (senior) kiểm soát chi phí LLM theo team (quota, budget, model nhỏ, cache, chargeback).
- Tiếng Việt có dấu đầy đủ; không backtick, không `${` trong template literal; mỗi câu có `**Tóm tắt:**`, cơ chế từng bước/Vì sao, bảng trade-off, ~~~seq luồng nhiều bên, pitfall, `### Ví dụ đời thực` có số liệu, `### Trả lời mẫu` (~150–220 từ), `> Senior tip:`, `follow` 2–3 câu, tags.
- Broad chủ đề RAG eval / prompt injection / chi phí đã có ở vòng trước nên chọn góc chưa có: label drift lifecycle (ai-171), dual-model+instruction hierarchy (ai-172), quota/chargeback theo team (ai-173).
- `node --check js/data/q-ai.js` OK; `node scripts/build-light-index.js` OK (index-light.js regenerated); `node scripts/validate.js`: không lỗi/cảnh báo nào về q-ai.js (ai: 173 câu hỏi). LỖI quiz-spring.js (inline code nested braces) là của T12, đã có trước và không phải file sở hữu, nên không sửa (luật 19).
- Id đã thêm: ai-171, ai-172, ai-173. Không commit.
Reviewed-by: kilo (T3126R)
