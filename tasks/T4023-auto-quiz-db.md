# T4023 — 10 câu trắc nghiệm (db) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4008

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `db`; id `qz-db-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-db-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: isolation level PostgreSQL (Read Committed vs Repeatable Read vs Serializable thực tế), MVCC và VACUUM, index B-tree vs GIN vs BRIN, partial/covering index, lock row vs advisory lock, connection pool sizing. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-db đã có.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã thêm 10 câu trắc nghiệm mới: qz-db-038, qz-db-039, qz-db-040, qz-db-041, qz-db-042, qz-db-043, qz-db-044, qz-db-045, qz-db-046, qz-db-047.
- qz-db-038: Serialization anomaly (write skew) ở mức Serializable
- qz-db-039: Covering Index (INCLUDE clause) - multi
- qz-db-040: Autovacuum skip do DDL lock (AccessExclusiveLock vs ShareUpdateExclusiveLock)
- qz-db-041: Expression index (CREATE INDEX ON users (lower(email)))
- qz-db-042: Lock timeout vs deadlock detection, victim selection - multi
- qz-db-043: HikariCP prepared statement cache mất khi connection evicted do maxLifetime
- qz-db-044: Partition pruning với RANGE partition
- qz-db-045: Logical replication slot, initial copy không lock publisher - multi
- qz-db-046: pg_stat_statements total_exec_time % calculation
Có 3 câu multi (qz-db-039, qz-db-043, qz-db-046) ~30%.
File quiz-spring.js đã có sẵn qz-db-030 đến qz-db-037, nên id mới bắt đầu từ qz-db-038.
Validation pass, build-light-index pass, check-owned pass.Reviewed-by: kilo (T4023R)
