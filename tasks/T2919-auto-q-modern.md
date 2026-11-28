# T2919 — 3 câu hỏi Senior Java (modern) vào q-java.js

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`
After: T2890

Thêm **3 câu hỏi phỏng vấn mới** (topic: modern) vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý**.

Chủ đề: record cho DTO và JPA projection (vì sao không dùng record làm entity), sealed interface + switch pattern xử lý kết quả thanh toán (Java 21), SequencedCollection và các API mới Java 21 hữu ích trong code nghiệp vụ.

> Vòng 4 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 3 câu vào js/data/q-java.js (topic modern), id nối tiếp modern-079: modern-080 (senior), modern-081 (lead), modern-082 (senior).

Chọn góc mới để không trùng câu đã có trong file (vòng 4 chủ đề):
- modern-080: record làm DTO nhận REQUEST (Bean Validation, Jackson -parameters, PATCH khó, class DTO thay thế) — khác modern-058/074/026 (record DTO/projection response + vì sao không làm entity).
- modern-081: sealed interface + switch pattern xử lý kết quả thanh toán (phân loại + quyết định hành động, guard when, exhaustiveness, DTO trung gian cho JSON webhook) — khác modern-075/064/004 (exhaustiveness chung, mô hình trạng thái, record pattern).
- modern-082: SequencedCollection + API Java 21 khác (SequencedSet/SequencedMap, TreeMap rate limiter cửa sổ trượt, List.of/Map.of, Stream.toList) — khác modern-076/079 (getFirst/getLast/reversed cơ bản, LRU, audit reversed).

Tất cả câu có **Tóm tắt**, cơ chế từng bước, code ≤ 30 dòng, bảng trade-off, pitfall production, ví dụ đời thực có số liệu, trả lời mẫu, Senior tip, follow 2-3 câu; viết tiếng Việt có dấu, không backtick, không ${.

node --check js/data/q-java.js: OK.
node scripts/build-light-index.js: OK (index-light.js regenerated).
node scripts/validate.js: không lỗi nào thuộc q-java.js. Các LỖI còn lại (q-banking.js, bugs.js, lessons-banking.js, q-soft.js…) nằm trong file do task khác sở hữu, không do task này thêm/sửa (tuân thủ AGENTS.md quy tắc 3), nên không sửa được ở đây.
Reviewed-by: kilo (T2919R)
