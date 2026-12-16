# T3844 — 10 câu trắc nghiệm (concurrency) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3831

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `concurrency`; id `qz-concurrency-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-concurrency-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: volatile vs synchronized vs Atomic*, happens-before, ExecutorService sizing, CompletableFuture (thenApply vs thenCompose, exceptionally, thread chạy callback), ConcurrentHashMap.compute, điều kiện deadlock, virtual threads pinning. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-concurrency đã có.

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
- Đã thêm 10 câu `qz-concurrency-146`..`qz-concurrency-155` vào `js/data/quiz-java.js` (topic `concurrency`): happens-before của `complete()`→`join()`; `orTimeout` không hủy supplier gốc; `allOf` không fail-fast/không hủy future con (multi); iterator weakly consistent + `size()` ước lượng của `ConcurrentHashMap` (multi); `computeIfAbsent` đệ quy cùng key ném Recursive update (đã kiểm chứng JDK thật); thứ tự core→queue→max khiến `maximumPoolSize` không được dùng khi queue còn chỗ; deadlock khóa dòng PostgreSQL vô hình với `jstack` (multi, lead); pinning của `synchronized` ngắn trên Java 21 tỉ lệ với thời gian giữ monitor (góc sâu hơn pinning cơ bản đã bão hoà); hàm trong `accumulateAndGet` chạy lại khi CAS thất bại nên không đặt tác dụng phụ; happens-before bắc cầu qua hai cờ volatile. Cố ý tránh các chủ đề đã bão hoà ghi trong task (chỉ khai thác góc sâu khác hẳn cho pinning).
- `node --check js/data/quiz-java.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (concurrency: 155 trắc nghiệm); `node scripts/check-owned.js tasks/T3844-auto-quiz-concurrency.md` → `check-owned: OK`. Không commit.

Reviewed-by: kilo (T3844R)
