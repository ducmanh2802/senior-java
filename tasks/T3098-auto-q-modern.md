# T3098 — 3 câu hỏi Senior Java (modern) vào q-java.js

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`
After: T3082

Thêm **3 câu hỏi phỏng vấn mới** (topic: modern) vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý**.

Chủ đề: record cho DTO và JPA projection (vì sao không dùng record làm entity), sealed interface + switch pattern xử lý kết quả thanh toán (Java 21), SequencedCollection và các API mới Java 21 hữu ích trong code nghiệp vụ.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Thêm 3 câu hỏi topic modern vào js/data/q-java.js với id nối tiếp id lớn nhất của topic (modern-091): modern-092 (senior, record @Embeddable + projection JPA, tại sao không làm entity), modern-093 (lead, sealed interface + switch xử lý kết quả thanh toán trong batch đối soát, idempotency), modern-094 (senior, SequencedCollection hàng đợi retry, addFirst/getFirst/removeLast/reversed).
- Góc chọn khác với câu đã có trong file (modern-074/075/076/081/083/085…): tình huống production khác và số liệu riêng.
- Chạy OK: node --check js/data/q-java.js; node scripts/build-light-index.js; node scripts/validate.js không báo lỗi liên quan q-java.js / index-light.js (các LỖI còn lại của validate là trong q-concurrency-jvm.js, labs-thread.js — file không sở hữu, không sửa theo quy tắc 3 AGENTS.md).
Reviewed-by: kilo (T3098R)
