# T3118 — 2 debug lab (sql) vào labs-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql.js`
After: T3108

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Báo cáo chậm do thống kê lỗi thời**: EXPLAIN ANALYZE PostgreSQL rows ước lượng 120 nhưng thực tế 1.800.000, chọn Nested Loop; sửa ANALYZE, autovacuum_analyze_scale_factor theo bảng. (2) **Bảng bị bloat do transaction mở lâu**: pg_stat_activity có session "idle in transaction" 6 giờ, n_dead_tup tăng, query chậm dần; sửa idle_in_transaction_session_timeout, sửa code giữ transaction.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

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
- Đã thêm 2 lab senior: `lab-sql-078`, `lab-sql-079` (id nối tiếp lớn nhất cũ là 077). Đếm id trước 77 → sau 79, không mất mục nào.
- Chủ đề (1) "thống kê lỗi thời → Nested Loop 120 vs 1,8M" đã có ở lab-sql-044/045/060/066/075 (stale theo thời gian / bulk load / partition cha / massive update). Chọn góc CHƯA có: **autovacuum bị TẮT ở cấp bảng** (`ALTER TABLE payment SET (autovacuum_enabled=false)`) làm đóng băng CẢ vacuum lẫn analyze → statistics 2 tháng, MCV thiếu `PENDING_SETTLE` → ước 120 vs 1,8M → Nested Loop; sửa `autovacuum_enabled=true` + `ANALYZE`, dài hạn cấm tắt + đặt `autovacuum_analyze_scale_factor` theo bảng.
- Chủ đề (2) "bloat do transaction mở lâu / idle in transaction 6h" đã có ở lab-sql-013/039/046/067/061/073 (idle in transaction, export cursor, prepared xact, logical slot, visibility map). Chọn góc CHƯA có: **autovacuum KHÔNG bị chặn (không xmin holder) mà bị THROTTLE** bởi `autovacuum_vacuum_cost_delay=2ms` + `autovacuum_vacuum_cost_limit=200` → gỡ ~1.850 tuple/s < sinh 2.000/s → n_dead_tup dao động 6–7M; sửa `ALTER TABLE orders SET (autovacuum_vacuum_cost_delay=0, autovacuum_vacuum_cost_limit=2000)`, tăng worker, giảm churn.
- Artifact tự nhất quán (reloptions, last_analyze, rows/loops, cost config, throughput), rubric 5 ý, hints 3, có `###` + `> Senior tip:`.
- Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (sql 77 → 79). KHÔNG commit.
Reviewed-by: kilo (T3118R)
