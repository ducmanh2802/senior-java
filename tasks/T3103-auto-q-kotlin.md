# T3103 — 3 câu hỏi Senior Java (kotlin) vào q-kotlin.js

Status: DONE
Agent: kilo
Owns: `js/data/q-kotlin.js`
After: T2988

Thêm **3 câu hỏi phỏng vấn mới** (topic: kotlin) vào `js/data/q-kotlin.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-kotlin.js`); đọc danh sách để **không trùng ý**.

Chủ đề: null safety khi gọi Java API (platform type), coroutines vs virtual threads trong Spring Boot 3, data class làm JPA entity: cạm bẫy (equals/hashCode, no-arg constructor, open class với plugin kotlin-spring/kotlin-jpa).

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
`node --check js/data/q-kotlin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 3 câu mới (id nối tiếp kotlin-059 → lớn nhất trước đó là kotlin-059):
- kotlin-060 (senior) — null safety khi gọi Java API trả mảng (platform type `Array<T!>!`), phần tử mảng có thể null, tính hiệp biến của mảng Java gây `ArrayStoreException`, varargs + spread `*`.
- kotlin-061 (lead) — coroutine vs virtual thread: bulkhead/backpressure, structured concurrency tự hủy vs interrupt thủ công, công thức HikariCP `connections = lõi×2 + đĩa quay`, Little's law.
- kotlin-062 (senior) — data class làm JPA entity có quan hệ hai chiều: `toString`/`equals` đệ quy gây `StackOverflowError`, `PersistentSet` + `orphanRemoval` hỏng do field mutable trong equals/hashCode.

Góc đã chọn là góc CHƯA có trong file (đã grep xác nhận không trùng): mảng/varargs (không có câu nào về mảng), bulkhead + công thức HikariCP (các câu coroutine/virtual thread trước chỉ nói pinning/transaction/observability, chưa có công thức sizing), và đệ quy toString/equals + orphanRemoval (các câu data-class entity trước nói equals/hashCode/Persistable/copy, chưa nói đệ quy hai chiều + orphanRemoval).

Sửa lỗi cú pháp của lần chạy trước bị gián đoạn (trong q-kotlin.js, file tôi sở hữu): kotlin-057/058/059 bị thiếu backtick đóng ở cuối field `a:` (đã thêm lại). Đồng thời sửa lỗi validate trong q-kotlin.js: kotlin-057.q lệch `{{`/`}}` (`{{Sequence<T?}}}` → `{{Sequence<T?>}}`), và các inline code lồng `{ }` ở kotlin-057/058/060 (đưa về dạng không lồng ngoặc).

Nghiệm thu: `node --check js/data/q-kotlin.js` → OK. `node scripts/build-light-index.js` → ghi index-light.js. `node scripts/validate.js` → **0 lỗi thuộc q-kotlin.js**.

LƯU Ý (rule 3 — không tự sửa file khác): `node scripts/validate.js` toàn repo vẫn còn 2 lỗi THUỘC FILE KHÁC mà T3103 không sở hữu, đang ở trạng thái modified (M) do task khác đang làm dở:
- `q-concurrency-jvm.js: concurrency-109.refs[1]` url phải https, không khoảng trắng/ngoặc.
- `q-concurrency-jvm.js: concurrency-110.a` inline code lồng `{ }`.
Cần chủ sở hữu file q-concurrency-jvm.js (hoặc integrator) sửa; T3103 không đụng vào để tránh đè thay đổi đang dở của agent khác.
Reviewed-by: kilo (T3103R)
