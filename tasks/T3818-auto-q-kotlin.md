# T3818 — 3 câu hỏi Senior Java (kotlin) vào q-kotlin.js

Status: DONE
Agent: kilo
Owns: `js/data/q-kotlin.js`
After: T3721

Thêm **3 câu hỏi phỏng vấn mới** (topic: kotlin) vào `js/data/q-kotlin.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-kotlin.js`); đọc danh sách để **không trùng ý**.

Chủ đề: null safety khi gọi Java API (platform type), coroutines vs virtual threads trong Spring Boot 3, data class làm JPA entity: cạm bẫy (equals/hashCode, no-arg constructor, open class với plugin kotlin-spring/kotlin-jpa).

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-kotlin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- **kotlin-066** (senior): null safety khi gọi Java API có tham số `@NotNull`/`@NonNull` (platform type) — giá trị nullable từ Kotlin đi qua Java không bị bắt ở compile time, NPE ném bên trong SDK và stack trace khó truy nguyên; xử lý bằng adapter Kotlin (kiểm tra `require` một lần tại ranh giới, lỗi rõ kèm requestId, không dùng `!!` tuỳ tiện), phía Java gắn `@NullMarked` cấp package + `@NotNull` tham số, Kotlin bật `-Xjsr305=strict` để bắt sớm lúc compile, contract test với fixture null. Góc mới so với các câu platform type trước đó (chưa có câu nào đào sâu vào ranh giới `@NotNull` + thiết kế adapter).
- **kotlin-067** (lead): virtual thread pinning do thư viện Java bên thứ ba có `synchronized` không sửa được — phát hiện bằng JFR `jdk.VirtualThreadPinned`, `-Djdk.tracePinnedThreads=full`, thread dump; cách duy nhất là isolate bằng dispatcher virtual thread riêng (`newVirtualThreadPerTaskExecutor().asCoroutineDispatcher().limitedParallelism(n)`) kèm `Semaphore` bulkhead. Ghi chú: chủ đề pinning cơ bản đã bão hoà, câu này đào góc "không sở hữu source thư viện" — thay `ReentrantLock` không làm được, isolate là cách duy nhất; JEP 491 ở JDK 24 giảm pin do `synchronized` nhưng vẫn pin do native method.
- **kotlin-068** (senior): entity id do ứng dụng gán (`UUID.randomUUID()`) khiến `save()` gọi `merge()` (SELECT + INSERT) thay vì `persist()` → batch 10.000 đơn = 20.000 query, pool cạn 503; sửa bằng `Persistable<Order>.isNew()` dựa trên `version == null`. Kèm cạm bẫy data class entity: no-arg constructor do kotlin-jpa sinh qua reflection không chạy `init`/initializer (validation đặt trong constructor nghiệp vụ), `equals`/`hashCode` theo business key bất biến, `open class` qua plugin kotlin-spring/allOpen để Hibernate tạo proxy lazy, không dùng `copy()` trên entity.
- Sửa cú pháp từ bản nháp bị vỡ template literal (backtick trần trong các `a` của 066/067/068): chuyển mọi backtick nội dung thành `{{code}}` theo convention của file; sửa một chỗ inline code chứa `{ }` lồng nhau trong 066. Chạy `node --check js/data/q-kotlin.js` OK; `node scripts/build-light-index.js` (cộng thêm build related/search index vì validate báo cũ); `node scripts/validate.js` sạch lỗi của `q-kotlin.js` (còn 2 lỗi nợ cũ ở `q-spring-data.js` dòng 24238, ngoài phạm vi task); `node scripts/check-owned.js tasks/T3818-auto-q-kotlin.md` → OK. Số câu kotlin tăng 65 → 68. Không commit.

Reviewed-by: kilo (T3818R)
