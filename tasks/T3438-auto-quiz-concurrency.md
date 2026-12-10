# T3438 — 10 câu trắc nghiệm (concurrency) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3427

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `concurrency`; id `qz-concurrency-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-concurrency-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: volatile vs synchronized vs Atomic*, happens-before, ExecutorService sizing, CompletableFuture (thenApply vs thenCompose, exceptionally, thread chạy callback), ConcurrentHashMap.compute, điều kiện deadlock, virtual threads pinning. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-concurrency đã có.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 10 câu `qz-concurrency-106` … `qz-concurrency-115` vào `js/data/quiz-java.js` (topic `concurrency`, nối tiếp id lớn nhất 105 trên toàn bộ `quiz*.js`; đếm trước/sau: quiz-java 89→99, toàn cục 105→115, không mất mục nào). `node --check` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` → `OK — không có lỗi.` Không commit.
- Phân bổ: 7 câu đơn (đáp án đúng tại vị trí 0×1, 1×2, 2×2, 3×2) + 3 câu `multi: true` (108, 112, 115); level mid 2 (106, 109), senior 6 (108, 110, 111, 112, 113, 115), lead 2 (107, 114).
- Góc mới tránh trùng 105 câu cũ (đã đọc toàn bộ qz-concurrency-001..105): 106 ticket bằng giá trị trả về của `incrementAndGet` để phát đúng 100 mã; 107 ABA + `AtomicStampedReference`; 108 happens-before qua submit/`Future.get()` (multi); 109 trần song song thật bị chặn ở connection pool (HikariCP 10 kết nối × 50 ms = 200 query/s) khi tăng Tomcat thread; 110 callback trên future đã hoàn thành chạy ngay trên thread đăng ký; 111 `exceptionallyCompose` cho phục hồi bất đồng bộ; 112 `compute` ném exception thì giữ nguyên mapping + cấm recursive update (multi); 113 deadlock do gọi callback (alien code) khi đang giữ khóa, sửa bằng snapshot + open call; 114 pinning trong native frame vẫn còn sau JEP 491/Java 24; 115 cặp hai trường volatile vẫn torn-read, sửa bằng một volatile reference tới snapshot immutable (multi).
- Đã kiểm chứng thực nghiệm bằng JDK 17 trước khi viết: compute ném RuntimeException giữ nguyên giá trị cũ và thread gọi nhận exception không bọc; recursive update ném `IllegalStateException("Recursive update")`; `thenApply` trên future đã hoàn thành chạy trên thread đăng ký (còn `thenApplyAsync` chạy trên commonPool); `exceptionallyCompose` nhận `CompletionException` có cause là lỗi gốc.
- Không viết về các chủ đề cấm (circuit breaker, idempotency, Semaphore, structured concurrency, Redis lock, token bucket, cache stampede). Trong 109 có nhắc HikariCP `maximumPoolSize` như trần tài nguyên, không phải distributed lock/rate-limit.
- Lưu ý vận hành: lần chạy `build-light-index.js` đầu tiên lỗi cú pháp ở `lessons-jpa.js` (file của task khác đang sửa dở trong cùng worktree); agent sở hữu đã sửa xong nên chạy lại cả build + validate đều OK.
Reviewed-by: kilo (T3438R)
