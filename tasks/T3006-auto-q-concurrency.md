# T3006 — 3 câu hỏi Senior Java (concurrency) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T2995

Thêm 3 câu hỏi mới (concurrency-105, concurrency-106, concurrency-107) vào js/data/q-concurrency-jvm.js.

Chủ đề: virtual threads trên Spring Boot 3.2+ (spring.threads.virtual.enabled): pinning với synchronized trên JDK 21, ThreadLocal và MDC, khi nào KHÔNG nên bật; CompletableFuture timeout + fallback (orTimeout, completeOnTimeout); thiết kế bulkhead khi gọi 3 đối tác chậm.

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 3 câu hỏi: concurrency-105 (senior, virtual thread Spring Boot 3.2: MDC không lan, pinning synchronized JDK 21, khi nào KHÔNG bật), concurrency-106 (senior, CompletableFuture timeout lồng + fallback, orTimeout không hủy tác vụ), concurrency-107 (lead, bulkhead 3 đối tác chậm: Semaphore/timeout/fallback/circuit-breaker riêng). Ba chủ đề đã có vòng trước ở concurrency-093/094/095 và concurrency-099/101/102–104 (trả lời ngắn), nên vòng này viết góc sâu hơn: sự cố production kèm số liệu, JFR VirtualThreadPinned, hoặcng orTimeout/cancel, bulkhead kèm circuit-breaker. Lỗi validate của lessons-modern.js là pre-existing, file không sở hữu, không đụng.
Reviewed-by: kilo (T3006R)
