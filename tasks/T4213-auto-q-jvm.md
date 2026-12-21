# T4213 — 3 câu hỏi Senior Java (jvm) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T4193

Thêm **3 câu hỏi phỏng vấn mới** (topic: jvm) vào `js/data/q-concurrency-jvm.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-concurrency-jvm.js`); đọc danh sách để **không trùng ý**.

Chủ đề: chọn GC cho service latency thấp (G1 vs ZGC generational JDK 21) có số liệu, container memory: -XX:MaxRAMPercentage và vì sao pod bị OOMKilled dù heap chưa đầy (native memory, thread stack, direct buffer), đọc JFR để tìm allocation hotspot.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 3 câu: jvm-127 (humongous khiến G1 Full GC dù heap trống, so sánh Generational ZGC JDK 21, có code streaming và số region), jvm-128 (MaxRAMPercentage chỉ áp lúc khởi động và bỏ qua khi có -Xmx, commit vs RSS, AlwaysPreTouch, pod 1 GiB), jvm-129 (custom event JFR + weight vs count của ObjectAllocationSample, level lead).

Góc chọn vì vòng 13 đã có jvm-121/124/126 và nhiều câu GC/OOM/JFR chung: đây là lỗi production khác — humongous chiếm region mà young GC bỏ qua; heap commit không trả RSS ngay và AlwaysPreTouch chiếm RAM sớm; custom event + weight để không tối ưu sai theo count. Không trùng các chủ đề bị cấm (circuit breaker, virtual threads cơ bản, rate limit...).

File: chỉ thêm 221 dòng, 0 xoá (qtool append, có lock); id nối tiếp jvm-126→129; so HEAD: 243 → 246 câu, 0 mục mất. check-owned: OK; node --check OK; index-light đã gồm 3 id.

validate: file của tôi không lỗi. validate thật hiện còn 1 lỗi cú pháp ở js/data/quiz-ops.js — thiếu một dấu '}' trước dòng id: 'qz-aws-164' (seam sau object trước), file của task khác nên theo luật không sửa. Đúng dòng '},' đó (hoặc để T4217 sửa) rồi chạy build-light-index + validate là ra 'OK — không có lỗi.'; tôi đã xác minh bằng cách vá đúng một dòng đó trong memory (không sửa file): validate OK, chỉ còn warning path/assess/related-index/search-index là pre-existing. index-light được sinh lại gồm 3 id bằng cách vá đúng dòng đó trong memory.
Reviewed-by: kilo (T4213R)
