# T3132 — PostgreSQL vận hành: 2 debug lab (sql) vào labs-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql.js`
After: T3131

Track "PostgreSQL vận hành cho backend dev" (người dùng yêu cầu 12/2026): lab thực chiến về vận hành DB mà backend Senior phải xử lý được. Thêm **2 debug lab** vào `js/data/labs-sql.js` theo schema AGENTS.md mục 10 (`category: 'sql'`, id `lab-sql-NNN` nối tiếp lớn nhất), đọc các lab đã có để không trùng ý. Artifact phải **giống thật và tự nhất quán** (log PostgreSQL 15/16 đúng định dạng, `pg_stat_*` view thật, `EXPLAIN (ANALYZE, BUFFERS)`, output `patronictl list`, `pg_stat_replication`, cấu hình postgresql.conf…), timestamp/LSN/số liệu khớp giữa các artifact và `answer`.

Chủ đề:
1. Migration thêm cột NOT NULL DEFAULT + index trên bảng 300 triệu dòng làm cả hệ thống treo: `ALTER TABLE` chờ ACCESS EXCLUSIVE lock sau một query dài, mọi query khác xếp hàng sau nó (lock queue); artifact: `pg_locks` + `pg_stat_activity` với `wait_event`, log; sửa: `lock_timeout`, `CREATE INDEX CONCURRENTLY`, chia bước expand/contract, Flyway/Liquibase không bọc transaction cho CONCURRENTLY.
2. Connection storm sau deploy: 40 pod × pool 20 = 800 kết nối vượt `max_connections`, lỗi `FATAL: sorry, too many clients already`; PgBouncer transaction mode và tương thích prepared statement/JDBC, tính pool size đúng.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 2 lab mới:
- `lab-sql-084`: Migration thêm cột NOT NULL DEFAULT + CREATE INDEX (không CONCURRENTLY) trên bảng 85M dòng gây lock queue hang (ShareLock conflict AccessShareLock), HikariCP pool cạn kiệt, 90% request timeout. Sửa: CREATE INDEX CONCURRENTLY, lock_timeout, blue-green, Flyway executeInTransaction=false.
- `lab-sql-085`: Connection storm sau deploy K8s: 38 pods × 25 pool = 950 connections vượt max_connections=400, FATAL "remaining connection slots", vòng luẩn quẩn HPA scale-up do CPU giả. Sửa: giảm pool size, PgBouncer transaction mode, HPA maxReplicas gắn công thức connection, custom metric.
Reviewed-by: kilo (T3132R)
