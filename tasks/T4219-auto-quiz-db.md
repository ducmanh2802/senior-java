# T4219 — 10 câu trắc nghiệm (db) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4202

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `db`; id `qz-db-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-db-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: isolation level PostgreSQL (Read Committed vs Repeatable Read vs Serializable thực tế), MVCC và VACUUM, index B-tree vs GIN vs BRIN, partial/covering index, lock row vs advisory lock, connection pool sizing. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-db đã có.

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
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu trắc nghiệm topic `db` vào `js/data/quiz-spring.js` (id qz-db-971..qz-db-980, nối tiếp qz-db-970):
- qz-db-971 (senior, multi): READ COMMITTED — UPDATE current read nhưng gán giá trị Java lỗi thời → lost update
- qz-db-972 (lead, multi): autovacuum scale_factor trên bảng lớn (1 tỷ hàng), ngưỡng mặc định 200M dead tuple, tune bằng ALTER TABLE SET
- qz-db-973 (mid): hash index chỉ hỗ trợ phép bằng, không dùng cho ORDER BY/truy vấn khoảng
- qz-db-974 (senior): index tổ hợp (created_at, customer_id), truy vấn khoảng trên cột đầu phá Sort trên cột thứ hai
- qz-db-975 (senior): khóa hàng SELECT ... FOR UPDATE giữ đến hết transaction (commit/rollback), không phải sau câu SELECT
- qz-db-976 (mid): connection idle bị tường lửa/load balancer đóng, pool trả kết nối chết; sửa bằng idleTimeout + validation query (SELECT 1)
- qz-db-977 (mid): PostgreSQL không có READ UNCOMMITTED, coi là READ COMMITTED, không dirty read
- qz-db-978 (mid): sau bulk INSERT, chạy VACUUM ANALYZE cập nhật thống kê cho planner
- qz-db-979 (senior, multi): phân biệt lỗi 40P01 deadlock, 55P03 NOWAIT/SKIP LOCKED, 40001 serialization failure
- qz-db-980 (mid): HikariCP minimumIdle giữ kết nối idle luôn mở, đặt thấp hơn khi tải biến động
3 câu multi: true (khoảng 1/4), đáp án đúng rải đều vị trí, explain giải thích đúng và sai từng phương án, không backtick, không `${`, tiếng Việt có dấu.
Reviewed-by: kilo (T4219R)
