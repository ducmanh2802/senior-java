# T2988 — 3 câu hỏi Senior Java (kotlin) vào q-kotlin.js

Status: DONE
Agent: kilo
Owns: `js/data/q-kotlin.js`
After: T2924

Thêm **3 câu hỏi phỏng vấn mới** (topic: kotlin) vào `js/data/q-kotlin.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-kotlin.js`); đọc danh sách để **không trùng ý**.

Chủ đề: null safety khi gọi Java API (platform type), coroutines vs virtual threads trong Spring Boot 3, data class làm JPA entity: cạm bẫy (equals/hashCode, no-arg constructor, open class với plugin kotlin-spring/kotlin-jpa).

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
`node --check js/data/q-kotlin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu (id nối tiếp kotlin-053): **kotlin-054** (senior) null safety khi Java trả kiểu nguyên thuỷ có hộp (Integer/Long/Boolean) → platform type → auto-unboxing NPE; **kotlin-055** (lead) phạm vi áp dụng của `spring.threads.virtual.enabled=true` (chỉ executor auto-configure, KHÔNG gồm HikariCP/executor tự tạo/parallelStream/Kafka) so với coroutine; **kotlin-056** (senior) data class làm entity + lifecycle (`@PrePersist`/`@PreUpdate`) và auditing (`@CreatedDate`/`@LastModifiedDate`) + `copy()`/merge/detached.
- Ba góc này CHƯA có ở các vòng trước (vòng trước đã bàn platform type String/List, coroutine vs virtual thread tổng quan, data class equals/hashCode/no-arg/open class/@Embeddable). Đã đọc toàn bộ 53 câu cũ để tránh trùng.
- `node --check js/data/q-kotlin.js` → OK. Nạp file: 56 câu, không trùng id, 3 câu mới đủ `**Tóm tắt:**` / `### Ví dụ đời thực` / `### Trả lời mẫu khi phỏng vấn` / `> Senior tip:` / follow=3, không backtick, không `${`.
- **Blocker ngoài phạm vi (không sửa theo luật 3):** `node scripts/build-light-index.js` và `node scripts/validate.js` chưa thể in `OK` do lỗi có sẵn ở file của task khác: `js/data/q-java.js:15091` có backtick lạ trong template literal làm dừng build-light-index (→ `index-light.js` cũ), cùng các lỗi WIP ở `lessons-modern.js`, `lessons-testing.js`, `lessons-banking.js`, `quiz-autotest.js`, và `undefined.js` không khai báo trong data-manifest. `validate.js` KHÔNG báo lỗi nào thuộc `q-kotlin.js`. Đề xuất: chủ sở hữu q-java.js sửa backtick dòng 15091 rồi chạy lại build-light-index; integrator chạy validate tổng.
Reviewed-by: kilo (T2988R)
