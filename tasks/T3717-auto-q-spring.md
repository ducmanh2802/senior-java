# T3717 — 3 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3709

Thêm **3 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: Spring Boot 4 / Spring Framework 7: CHỈ nêu điều đã công bố chắc chắn (baseline Java 17 và hỗ trợ tới Java 25, nền Jakarta EE 11, null-safety bằng JSpecify, hỗ trợ API versioning trong Spring MVC/WebFlux, HTTP interface client (@HttpExchange, @ImportHttpServices), nâng cấp từ Boot 3.x: việc cần làm và rủi ro). **Mỗi câu ghi rõ phiên bản, so sánh với Boot 3.x, không suy đoán tính năng chưa chắc; không chắc thì bỏ**.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu vào `js/data/q-spring-data.js` (id nối tiếp sau spring-161): `spring-162` (senior), `spring-163` (lead), `spring-164` (senior). Chỉ thêm trước dòng `);` cuối file, không sửa mục đã có.
- File đã có spring-136 (kế hoạch migrate Boot 3.5→4.0), spring-137 (resilience core), spring-138 (cấu hình API versioning + HTTP client overview), spring-139 (JSpecify/NullAway). Để không trùng, chọn ba góc sâu/chưa có: (162) baseline Java 17–25 ở mức bytecode — vỡ class file version khi biên dịch JDK 25 chạy JVM 17 và cách khóa `--release 17`/CI JDK 17; (163) vòng đời vận hành của API versioning (đo traffic theo version, Deprecation/Sunset, xử lý version lạ/thiếu, ngưỡng xoá bản cũ, client im lặng) thay vì chỉ cấu hình; (164) hỏng JSON âm thầm khi chuyển Jackson 3 (`tools.jackson`) + Jakarta EE 11 — Jackson 2 sót qua thư viện coexist, mapper tự tạo bỏ qua cấu hình Boot, chẩn đoán bằng dependency tree + contract test.
- Không viết thêm các chủ đề đã bão hoà theo task (circuit breaker, idempotency, virtual threads, golden signals...).
- Kiểm chứng: `node --check js/data/q-spring-data.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3717-auto-q-spring.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3717R)
