# T3130 — PostgreSQL vận hành: 2 debug lab (sql) vào labs-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql.js`

Notes: Đã thêm lab-sql-080 (PITR khôi phục DELETE thiếu WHERE, base backup + WAL archive + pg_waldump) và lab-sql-081 (replica lag 40p read-after-write, pg_stat_replication + synchronous commit) vào js/data/labs-sql.js, chèn trước dòng `);` cuối file. Đã chạy build-light-index.js, build-related-index.js, validate.js → OK.

Track "PostgreSQL vận hành cho backend dev" (người dùng yêu cầu 12/2026): lab thực chiến về vận hành DB mà backend Senior phải xử lý được. Thêm **2 debug lab** vào `js/data/labs-sql.js` theo schema AGENTS.md mục 10 (`category: 'sql'`, id `lab-sql-NNN` nối tiếp lớn nhất), đọc các lab đã có để không trùng ý. Artifact phải **giống thật và tự nhất quán** (log PostgreSQL 15/16 đúng định dạng, `pg_stat_*` view thật, `EXPLAIN (ANALYZE, BUFFERS)`, output `patronictl list`, `pg_stat_replication`, cấu hình postgresql.conf…), timestamp/LSN/số liệu khớp giữa các artifact và `answer`.

Chủ đề:
1. Lỡ chạy `DELETE` thiếu WHERE trên bảng orders lúc 14:32 → khôi phục về thời điểm ngay trước (PITR): base backup + WAL archive (pgBackRest hoặc pg_basebackup + archive_command), `recovery_target_time`, khôi phục ra instance riêng rồi copy dữ liệu về thay vì restore đè production; artifact: log server, `pgbackrest info`, timeline.
2. Replica đọc bị trễ 40 phút, API đọc-sau-ghi trả dữ liệu cũ: `pg_stat_replication` (write/flush/replay lag), long-running query trên replica bị `hot_standby_feedback`/conflict, WAL sender; cách sửa ngắn hạn và dài hạn (định tuyến read-your-writes về primary).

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
Reviewed-by: kilo (T3130R)
