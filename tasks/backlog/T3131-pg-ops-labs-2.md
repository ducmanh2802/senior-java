# T3131 — PostgreSQL vận hành: 2 debug lab (sql) vào labs-sql.js

Status: TODO
Agent: kilo
Owns: `js/data/labs-sql.js`
After: T3130

Track "PostgreSQL vận hành cho backend dev" (người dùng yêu cầu 12/2026): lab thực chiến về vận hành DB mà backend Senior phải xử lý được. Thêm **2 debug lab** vào `js/data/labs-sql.js` theo schema AGENTS.md mục 10 (`category: 'sql'`, id `lab-sql-NNN` nối tiếp lớn nhất), đọc các lab đã có để không trùng ý. Artifact phải **giống thật và tự nhất quán** (log PostgreSQL 15/16 đúng định dạng, `pg_stat_*` view thật, `EXPLAIN (ANALYZE, BUFFERS)`, output `patronictl list`, `pg_stat_replication`, cấu hình postgresql.conf…), timestamp/LSN/số liệu khớp giữa các artifact và `answer`.

Chủ đề:
1. Bảng events phình 120 GB dù chỉ 8 GB dữ liệu sống: autovacuum không theo kịp vì transaction idle dài giữ xmin (`idle in transaction` từ app quên commit), `n_dead_tup`, `pg_stat_activity`, `age(datfrozenxid)` tiến gần wraparound; sửa: idle_in_transaction_session_timeout, tuning autovacuum per-table, pg_repack.
2. Failover Patroni lúc giờ cao điểm: primary mất mạng 25 giây, Patroni promote replica, app HikariCP giữ connection cũ ghi vào primary cũ (split-brain bị fencing chặn) → lỗi `read-only transaction`; artifact: `patronictl list`, log Patroni, log app; sửa: target_session_attrs=read-write, multi-host JDBC URL, maxLifetime, retry idempotent.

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
