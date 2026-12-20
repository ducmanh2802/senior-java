# T4132 — 2 debug lab (sql) vào labs-sql-2.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`
After: T4113

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql-2.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Báo cáo chậm do thống kê lỗi thời**: EXPLAIN ANALYZE PostgreSQL rows ước lượng 120 nhưng thực tế 1.800.000, chọn Nested Loop; sửa ANALYZE, autovacuum_analyze_scale_factor theo bảng. (2) **Bảng bị bloat do transaction mở lâu**: pg_stat_activity có session "idle in transaction" 6 giờ, n_dead_tup tăng, query chậm dần; sửa idle_in_transaction_session_timeout, sửa code giữ transaction.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 2 lab level senior vào `js/data/labs-sql-2.js` (id nối tiếp 121):

- `lab-sql-122` — Job đối soát giữ một transaction REPEATABLE READ 9h30 (active, không idle), xmin/backend_xmin 765432109, VACUUM 0 removable/11.842.311 nonremovable, heap 14.820 MB, age(relfrozenxid) 189.442.110. Sửa: terminate + VACUUM (ANALYZE) + pg_repack nếu cần; dài hạn chunking 20.000/lô, COMMIT mỗi lô, checkpoint reconcile_checkpoint, upsert idempotent, hai pha nếu cần snapshot, watchdog/transaction_timeout, alert xact_age.
- `lab-sql-123` — Backfill thay 120 dòng tháng 11 bằng 1.800.000 dòng (DELETE 120 + COPY 1.800.000, COMMIT 09:05:42), chỉ VACUUM không ANALYZE; planner ước 120 vs thực 1.800.000, Nested Loop 8 × 225.000, 48,2 giây. Sửa: ANALYZE order_fact, ALTER TABLE SET (autovacuum_analyze_scale_factor=0.01, autovacuum_analyze_threshold=20000) (ngưỡng ~162.000), ANALYZE trong runbook sau replace/backfill, monitoring last_analyze/n_mod_since_analyze.

Ghi rõ để tránh trùng: lab-sql-120 đã có incremental INSERT + autovacuum starvation; lab-sql-121/067/097/095 đã có idle in transaction 6h/SSE/FETCH; lab-sql-106/104 đã có thống kê tươi nhưng lệch phân bố/extended stats. Vì vậy 122 chọn transaction **active dài** (không idle) và 123 chọn **replace targeted DELETE+COPY** (không incremental import), cùng bảo đúng kỹ thuật ANALYZE/scale_factor.

Lưu ý khi sửa file: `js/data/labs-sql-2.js` bị gián đoạn cú pháp (`},,` sau lab 120, thiếu comma sau câu kết `answer` của 120/121, thiếu `);` cuối file). Đã sửa các lỗi cú pháp đó để file chạy, không sửa nội dung câu/trả lời của lab 120/121. Không commit, không branch, không kill process theo tên, không mở browser.

Kết quả: `node --check js/data/labs-sql-2.js` OK; `node scripts/build-light-index.js` OK (ghi `js/data/index-light.js`); `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn warning pre-existing: path.js 81 lesson chưa trong PATH, assess thiếu câu lead ở collections/jvm, related-index/search-index stale); `node scripts/check-owned.js tasks/T4132-auto-labs-sql.md` → `check-owned: OK`.
Reviewed-by: kilo (T4132R)
