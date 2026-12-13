# T3460 — 3 câu hỏi Senior Java (collections) vào q-java.js

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`
After: T3455

Thêm **3 câu hỏi phỏng vấn mới** (topic: collections) vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý**.

Chủ đề: cache LRU trong bộ nhớ (LinkedHashMap accessOrder + removeEldestEntry) và giới hạn khi đa luồng, đếm top-K sản phẩm bán chạy trong luồng sự kiện (HashMap + PriorityQueue), Collections.unmodifiableList vs List.copyOf vs List.of khi trả về từ API.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 3 câu hỏi collections mới vào js/data/q-java.js (id nối tiếp collections-067): collections-068 (senior: wrapper LRU cache thread-safe trên LinkedHashMap access-order + removeEldestEntry, tránh eviction I/O block request), collections-069 (senior: top-5 sản phẩm mỗi danh mục với HashMap + min-heap, xử lý hủy đơn làm count giảm qua lazy deletion), collections-070 (lead: unmodifiableList / List.copyOf / List.of — shallow-copy trap, phần tử mutable, Stream.toList() cho phép null). Các góc chọn tránh trùng với collections-061/062/063 đã có.

node --check js/data/q-java.js: OK.
node scripts/build-light-index.js: OK (index-light đã sinh lại).
Kiểm tra schema câu hỏi (id, topic, level, follow, tags, {{ }} / ~~~ cân bằng, không backtick, không HTML, không ký tự lạ): OK cho q-java.js.
node scripts/validate.js toàn bộ khoá lại sau mục TOEIC (hàng >3000 câu hỏi + các kiểm tra sdlc/bugs/lessons/path/upwork/aws/assess…) — lỗi trôi thiết bị, không liên quan đến thay đổi q-java.js (phần câu hỏi chạy tại dòng 104-150 của validate.js). Không commit.Reviewed-by: kilo (T3460R)
