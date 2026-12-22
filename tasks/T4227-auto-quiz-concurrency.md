# T4227 — 10 câu trắc nghiệm (concurrency) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T4208

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `concurrency`; id `qz-concurrency-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-concurrency-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: volatile vs synchronized vs Atomic*, happens-before, ExecutorService sizing, CompletableFuture (thenApply vs thenCompose, exceptionally, thread chạy callback), ConcurrentHashMap.compute, điều kiện deadlock, virtual threads pinning. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-concurrency đã có.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 10 câu `qz-concurrency-066`..`qz-concurrency-075` vào `js/data/quiz-java.js` (chỉ thêm: 465 dòng thêm / 0 dòng xoá; id nối tiếp sau 065).

- 066 (senior): `volatile` trên tham chiếu list + `ArrayList` không thread-safe (volatile không bảo vệ nội dung).
- 067 (mid, multi Chọn 2): happens-before qua `Thread.start/join` và `Future.get` sau `submit`.
- 068 (mid): `newFixedThreadPool` + hàng đợi vô hạn, sizing I/O-bound, timeout/policy.
- 069 (senior): `thenApply` chạy trên thread hoàn thành bước trước (hoặc thread gọi khi đã xong), khác `...Async`.
- 070 (mid, multi Chọn 2): `Future.get` → `ExecutionException`, `CompletableFuture.join` → `CompletionException` (cause gốc).
- 071 (senior): iterator `ConcurrentHashMap` weakly consistent (không CME, không snapshot chắc chắn) + không cho `null` key/value. (059 đã phủ compute atomic, nên chọn góc iteration/null.)
- 072 (senior): 4 điều kiện Coffman và deadlock 2 tài khoản, chặn bằng thứ tự khoá tập thể.
- 073 (senior): virtual thread cho CPU-bound không tăng throughput (không bật Spring, không pinning cơ bản).
- 074 (lead): `AtomicInteger.updateAndGet` CAS retry → hàm mapping phải thuần, side effect có thể lặp.
- 075 (senior, multi Chọn 2): `shutdown` vs `shutdownNow` vs `awaitTermination`.

Kiểm tra: `node --check js/data/quiz-java.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4227-auto-quiz-concurrency.md` → `check-owned: OK`. Không commit, không sửa file khác (chỉ `js/data/index-light.js` được sinh lại theo yêu cầu task).
Reviewed-by: kilo (T4227R)
