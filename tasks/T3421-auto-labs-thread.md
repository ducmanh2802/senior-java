# T3421 — 2 debug lab (thread) vào labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`
After: T3409

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-thread.js` để không trùng tình huống. id `lab-thread-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **CompletableFuture chạy trên ForkJoinPool.commonPool bị chặn bởi I/O**: jstack cho thấy toàn bộ worker của commonPool đang WAITING trong HTTP client, API khác dùng parallelStream cũng treo; sửa bằng executor riêng có bound. (2) **synchronized quanh gọi DB làm 200 thread BLOCKED**: jstack nhiều thread BLOCKED chờ cùng monitor <0x...>, 1 thread RUNNABLE trong socketRead; sửa bằng thu hẹp critical section / lock theo key.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-thread.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 2 lab senior vào `js/data/labs-thread.js` (id nối tiếp sau lab-thread-054, tổng thread labs 54 → 56): **lab-thread-055** "orTimeout 2 giây nhưng worker commonPool kẹt 120 giây: timeout ảo và retry khuếch đại" và **lab-thread-056** "Stripe lock 16 ô va chạm merchant: gần 200 thread BLOCKED chờ một thread đọc DB".
- Chọn góc chưa có vì cả hai ý được giao đều đã có nhiều bài (commonPool I/O: 010/020/024/028/030/034/036/043/045/047/053; synchronized quanh DB: 003/009/023/025/031/044): lab-055 đào sâu cơ chế {{orTimeout}} không dừng được HTTP đồng bộ (worker bị giữ tới read timeout 120 giây, lệch với log "timeout after 2000ms"), hệ số khuếch đại Little 25 req/s × 120 giây = 3.000 worker so với parallelism 3 của pod 4 vCPU, retry 3 lần của gateway và queuedSubmissionCount phình tới 1.842, lan sang health indicator. Lab-056 lấy biến thể striped lock 16 ô: ba merchant (SHOP-TOP1/SHOP-BEAUTY/SHOP-COFFEE, đã kiểm chứng cùng {{(hash & 0x7fffffff) % 16 == 3}} bằng Java hashCode) va chạm vào cùng ô khóa 3 (false contention), thread giữ khóa gọi {{MAX(seq)}} trong critical section với index chỉ có {{merchant_id}} nên merchant nóng quét ~18 triệu dòng của chính nó mất 2.841 ms (đối chứng bằng ảnh chụp {{pg_stat_activity}}), bề mặt sửa là index ghép {{(merchant_id, seq DESC)}} (CREATE INDEX CONCURRENTLY) và bỏ khóa JVM bằng UPDATE nguyên tử trên bảng đếm theo merchant (đúng cho 3 pod, kèm trade-off hụt số khi rollback). Không viết về các chủ đề cấm (circuit breaker/idempotency key/Semaphore/structured concurrency/Redis lock/token bucket/cache stampede).
- Artifact tự nhất quán: lab-055 dump 14:06:12 có đủ 3 worker {{ForkJoinPool-1-worker-1/2/3}} ở {{NioSocketImpl.timedRead}} → {{SupplierClient.fetchPrice:74}} → {{CompletableFuture$AsyncSupply.run}}, log mốc 14:05:58.120 → timeout 14:06:00.121 → socket timeout 14:07:58.120 (120.000 ms) và queuedSubmissions 312 → 1.842; lab-056 monitor <0x000000076c4e1a20> khớp giữa jstack/log/{{pg_stat_activity}}, thời lượng slow query 2.841 ms khớp mốc 09:41:02.113 → 09:41:05.002.
- Nghiệm thu: `node --check js/data/labs-thread.js` OK; đã chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → `OK — không có lỗi.` (thread: 56 lab). Chỉ thêm vào file sở hữu, không sửa lab cũ, không commit. Cảnh báo cũ không liên quan (lessons thiếu trong PATH, related/search index cũ) giữ nguyên như trước. Lưu ý: trong lúc validate có một agent song song đang làm việc trên worktree chung (file untracked `js/data/banking-part.js` từng khiến validate báo lỗi khai báo manifest), nhưng lần chạy cuối validate trên cây chính đã OK trở lại, không liên quan tới task này.

Reviewed-by: kilo (T3421R)
