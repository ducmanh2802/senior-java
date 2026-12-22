# T4226 — 2 debug lab (sql) vào labs-sql-2.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`
After: T4212

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql-2.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Báo cáo chậm do thống kê lỗi thời**: EXPLAIN ANALYZE PostgreSQL rows ước lượng 120 nhưng thực tế 1.800.000, chọn Nested Loop; sửa ANALYZE, autovacuum_analyze_scale_factor theo bảng. (2) **Bảng bị bloat do transaction mở lâu**: pg_stat_activity có session "idle in transaction" 6 giờ, n_dead_tup tăng, query chậm dần; sửa idle_in_transaction_session_timeout, sửa code giữ transaction.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/labs-sql-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 debug lab (sql, senior) vào `js/data/labs-sql-2.js`, chèn trước dòng `);` cuối file, id nối tiếp sau `lab-sql-129`:
- `lab-sql-130`: Báo cáo doanh số theo khu vực chậm 28 giây sau nạp batch đêm — statistics cũ ước 200 dòng, thực tế 2.100.000, chọn Nested Loop. Tình huống khác lab-sql-044/066: bảng `order_daily_fact` 300 triệu dòng, nạp đêm 1.4 triệu (0,5%) chưa chạm ngưỡng autoanalyze (scale 0.1 → 30 triệu), histogram `order_date` dừng 25/03 không chứa ngày 11/04. Sửa: ANALYZE ngay, giảm `autovacuum_analyze_scale_factor` (0.01), thêm ANALYZE vào cuối ETL.
- `lab-sql-131`: Job tính hoa hồng mở một transaction 6 giờ mới commit — bảng `commission_event` phình, n_dead_tup 3,6 triệu (20%), query chậm dần. Tình huống khác lab-sql-045/067: job khóa 900.000 sự kiện bằng `SELECT ... FOR UPDATE` rồi tính toán chậm trong bộ nhớ, chỉ commit cuối (không gọi dịch vụ ngoài như lab 067, không stream đến client như lab 045). Sửa: terminate backend + VACUUM, commit theo kho nhỏ (5.000/transaction), không giữ FOR UPDATE qua tính toán, đặt `idle_in_transaction_session_timeout` + `statement_timeout`.

Verify: `node --check js/data/labs-sql-2.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (sql labs 129 → 131); `node scripts/check-owned.js tasks/T4226-auto-labs-sql.md` → OK.
Lưu ý môi trường: `quiz-ops.js` (sở hữu T12, không phải file này) từng bị lỗi cú pháp trong working tree khiến `build-light-index`/validate failed trước đó; tại thời điểm hoàn tác validate đã in `OK — không có lỗi.` và không sửa file ngoài quyền sở hữu.
Reviewed-by: kilo (T4226R)
