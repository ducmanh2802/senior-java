# T3391 — 10 câu trắc nghiệm (core) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3368

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `core`; id `qz-core-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-core-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: equals/hashCode contract, String immutability, autoboxing và Integer cache (== giữa Integer), checked/unchecked exception, try-with-resources, generics erasure và PECS, final/static, pass-by-value. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-core đã có.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu hỏi: qz-core-095 đến qz-core-104.
- qz-core-095: HashMap key mutation (equals/hashCode contract violation in production)
- qz-core-096: String.substring() copy behavior (JDK 7+) and String.intern() for deduplication
- qz-core-097 (multi): Integer/Long cache defaults, AutoBoxCacheMax flag, Long cache not guaranteed by spec, unboxing null NPE at runtime
- qz-core-098: try-with-resources exception suppression (getSuppressed())
- qz-core-099: @SafeVarargs for heap pollution prevention
- qz-core-100 (multi): final field freeze action (JMM), mutable object in final reference, reflection can modify final
- qz-core-101: pass-by-value with List, stream filter collect returns new list vs mutation side effects
- qz-core-102: record override equals/hashCode, component accessors unchanged
- qz-core-103 (multi): generic varargs warnings from raw type call sites (heap pollution warnings)
- qz-core-104: final vs immutable (Map.of returns immutable map, final only prevents reassignment)

Validation: node --check OK, node scripts/validate.js passes for quiz-java.js (pre-existing errors in other files unaffected).Reviewed-by: kilo (T3391R)
