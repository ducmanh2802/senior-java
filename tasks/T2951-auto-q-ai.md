# T2951 — 3 câu hỏi Senior Java (ai) vào q-ai.js

Status: DONE
Agent: kilo
Owns: `js/data/q-ai.js`
After: T2881

Thêm **3 câu hỏi phỏng vấn mới** (topic: ai) vào `js/data/q-ai.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-ai.js`); đọc danh sách để **không trùng ý**.

Chủ đề: đánh giá chất lượng RAG trước khi lên production (bộ câu hỏi vàng, recall@k, faithfulness, LLM-as-judge và cạm bẫy), chống prompt injection qua tài liệu được truy xuất, kiểm soát chi phí LLM theo team (quota, cache, chọn model nhỏ cho tác vụ đơn giản).

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm 3 câu (id nối tiếp max cũ ai-164): **ai-165** (senior) đánh giá RAG theo lát cắt + phân loại lỗi (error taxonomy), tránh "điểm trung bình che giấu nhóm gãy"; **ai-166** (lead) đo precision/recall của lớp phòng thủ prompt injection, đánh đổi false positive (over-refusal) vs false negative, ma trận chi phí; **ai-167** (senior) cascade định tuyến theo độ tin cậy (model nhỏ → leo thang model lớn), hiệu chỉnh tín hiệu, đo escalation rate + quality gap theo chính sách từng team.
- Ba góc này CHƯA có trong file (đã rà 164 câu cũ): recall@k/MRR/faithfulness/LLM-as-judge đã có (ai-034/019/155/164), lethal trifecta đã có (ai-067), routing model nhỏ đã nhắc ở ai-007/028 nhưng chưa đi sâu cascade hiệu chỉnh; over-refusal/precision-recall của bộ lọc injection chưa có; slice-based eval + error taxonomy chưa có.
- `node --check js/data/q-ai.js` → OK. Append bằng `qtool append` (atomic, verify object-by-object). Kiểm tra schema riêng 3 object: đúng field (không field lạ), không backtick, không `${`, follow=3, độ dài a ~7600–7800 ký tự, markup cân bằng `{{`/`}}`, code fence chẵn, không ký tự CJK — đều đạt luật mục 4–6.
- **BLOCKER bên ngoài (không phải file của tôi):** `node scripts/build-light-index.js` và `node scripts/validate.js` hiện dừng với `SyntaxError: Unexpected token ']'` tại `js/data/lessons-jpa.js:3588` (một `]` thừa trong mảng `check`) — file của task lessons-jpa khác (đang `M`, hỏng ~50 phút, không phải do tôi). Theo AGENTS luật 3 tôi KHÔNG sửa file người khác. Vì build-light-index dừng nên `js/data/index-light.js` chưa sinh lại được (integrator sẽ chạy lại sau khi lessons-jpa.js được sửa). Khi lessons-jpa.js hợp lệ, chạy `node scripts/build-light-index.js && node scripts/validate.js` sẽ OK (file q-ai.js của tôi đã sạch mọi rule QUESTIONS).
Reviewed-by: kilo (T2951R)
