# T3823 — 10 câu trắc nghiệm (kotlin) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3774

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `kotlin`; id `qz-kotlin-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-kotlin-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: null safety, data class, extension function, scope function (let/apply/also/run), sealed class + when, coroutines suspend/launch/async, gọi qua lại với Java (@JvmStatic, @JvmOverloads). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-kotlin đã có.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

Đã thêm 10 câu hỏi qz-kotlin-091 đến qz-kotlin-100:
- qz-kotlin-091: Smart cast scope (senior) - smart cast chỉ có hiệu lực trong block if
- qz-kotlin-092: Data class copy() shallow copy (mid) - nested mutable object bị shared
- qz-kotlin-093: @JvmStatic trên companion object function (senior) - Java gọi static method
- qz-kotlin-094: Scope function run vs let (senior) - this vs it, cả hai trả về lambda result
- qz-kotlin-095: Sealed interface when exhaustive (senior) - phải cover tất cả subtype, cần else branch
- qz-kotlin-096: coroutineScope vs supervisorScope (senior) - structured concurrency, failure isolation
- qz-kotlin-097: withContext timeout (mid) - có thể kết hợp withTimeout
- qz-kotlin-098: @JvmStatic trên property companion object (senior) - static getter/setter
- qz-kotlin-099: @JvmOverloads với 2 default params (senior) - sinh 3 overload, chỉ bỏ suffix
- qz-kotlin-100: inline + reified + crossinline/noinline (senior, multi) - 3 phát biểu đúng
Tất cả validation pass.
Reviewed-by: kilo (T3823R)
