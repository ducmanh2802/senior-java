# T3210 — 4 câu hỏi mid-level (topic ai) vào q-ai.js

Status: DONE
Agent: kilo
Owns: `js/data/q-ai.js`
After: T3163

Topic **ai** chỉ có 10/174 câu level `mid` (5.7%, mục tiêu ~25%, xem docs/AUDIT.md mục 14). Thêm **4 câu hỏi mới, level `mid`** (topic: ai) vào `js/data/q-ai.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-ai.js`); đọc danh sách để **không trùng ý**.

Câu mid = nền tảng mà dev 2–4 năm phải nắm chắc, hỏi theo phong cách phỏng vấn thật ("Bạn sẽ … thế nào?", "Vì sao …?"), không hỏi định nghĩa suông. Gợi ý ý (chọn ý chưa có trong file): embedding là gì và đo độ giống bằng cosine; chia chunk tài liệu cho RAG (kích thước, overlap); token, context window và ước lượng chi phí một request; gọi LLM API từ Spring Boot an toàn (timeout, retry, không log prompt chứa dữ liệu nhạy cảm).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu.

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
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Added 4 mid-level questions to js/data/q-ai.js: ai-174 (embedding + cosine), ai-175 (chunking), ai-176 (token/context/cost), ai-177 (calling LLM from Spring Boot safely). Pre-existing validate errors in lessons-nextjs.js unrelated.
Reviewed-by: kilo (T3210R)
