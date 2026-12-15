# T3804 — 3 câu hỏi Senior Java (core) vào q-java.js

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`
After: T3798

Thêm **3 câu hỏi phỏng vấn mới** (topic: core) vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý**.

Chủ đề: câu **live-coding "viết ngay"** có LỜI GIẢI JAVA ĐẦY ĐỦ chạy được (≤ 60 dòng, có main/ví dụ chạy thử): (1) LRU cache bằng LinkedHashMap(accessOrder) và bản tự cài HashMap + doubly linked list O(1); (2) simple expression parser (đệ quy xuống, + - * / ngoặc, ưu tiên toán tử); (3) consistent hashing với virtual node (TreeMap, thêm/bỏ node, đo tỉ lệ key bị dồn lại). Mỗi câu: đề bài như interviewer đọc, hỏi lại yêu cầu (clarify), phân tích độ phức tạp, test case biên, cách mở rộng khi interviewer hỏi tiếp.

> **Tỉ lệ level:** ít nhất 40% số câu phải là `level: 'mid'` (câu nền tảng Senior phải nắm chắc: cơ chế cơ bản, so sánh 2 lựa chọn, lỗi phổ biến), phần còn lại senior/lead.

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- IDs thêm: `core-132` (LRU cache, level mid), `core-133` (expression parser recursive descent, level mid), `core-134` (consistent hashing với virtual node + replication, level lead). Level: 2/3 = 66.7% mid ≥ 40% yêu cầu.
- Các câu chọn góc live-coding mới (không trùng ý của core-129/core-130/core-131: đó đã viết bản cơ bản; đây là bản có code đầy đủ chạy được, clarify trước, test case biên, mở rộng, bảng trade-off, pitfall production).
- Không viết thêm câu về các chủ đề đã bão hoà (circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket, cache stampede, phân trang keyset/OFFSET, virtual threads, 4 golden signals).
- Đã chạy: `node --check js/data/q-java.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` (→ OK — không có lỗi), `node scripts/check-owned.js tasks/T3804-auto-q-core.md` (→ check-owned: OK).
Reviewed-by: kilo (T3804R)
