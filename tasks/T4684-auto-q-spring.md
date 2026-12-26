# T4684 — 3 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T4658

Thêm **3 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: Spring Boot 4 / Spring Framework 7: CHỈ nêu điều đã công bố chắc chắn (baseline Java 17 và hỗ trợ tới Java 25, nền Jakarta EE 11, null-safety bằng JSpecify, hỗ trợ API versioning trong Spring MVC/WebFlux, HTTP interface client (@HttpExchange, @ImportHttpServices), nâng cấp từ Boot 3.x: việc cần làm và rủi ro). **Mỗi câu ghi rõ phiên bản, so sánh với Boot 3.x, không suy đoán tính năng chưa chắc; không chắc thì bỏ**.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
Đã thêm 3 câu: spring-197 (senior), spring-198 (lead), spring-199 (senior) vào js/data/q-spring-data.js. Góc chọn để trùng ý ít nhất:
- spring-197: versioning + cache/CDN/Vary (spring-138 và 163 đã gồm cấu hình và vòng đời version, chưa gồm hệ quả cache key).
- spring-198: nâng Boot 3.x -> 4.0 như dự án (thứ tự, canary, test hợp đồng, rollback); 164/171/173 đã gồm các thay đổi kỹ thuật cụ thể.
- spring-199: JSpecify là annotation compile-time, không phải runtime check; 139/174 đã gồm migration/cấu hình.
Đã chạy: node --check, node scripts/qtool.js check (OK), node scripts/build-light-index.js, node scripts/validate.js (OK — không có lỗi.), node scripts/check-owned.js tasks/T4684-auto-q-spring.md (check-owned: OK). Không commit, không sửa file khác ngoài q-spring-data.js và index-light.js do build sinh.
Reviewed-by: kilo (T4684R)
