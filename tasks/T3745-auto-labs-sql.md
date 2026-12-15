# T3745 — 2 debug lab (sql) vào labs-sql-2.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`
After: T3729

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql-2.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Báo cáo chậm do thống kê lỗi thời**: EXPLAIN ANALYZE PostgreSQL rows ước lượng 120 nhưng thực tế 1.800.000, chọn Nested Loop; sửa ANALYZE, autovacuum_analyze_scale_factor theo bảng. (2) **Bảng bị bloat do transaction mở lâu**: pg_stat_activity có session "idle in transaction" 6 giờ, n_dead_tup tăng, query chậm dần; sửa idle_in_transaction_session_timeout, sửa code giữ transaction.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm **lab-sql-096** và **lab-sql-097** vào `js/data/labs-sql-2.js` (chỉ thêm 2 mục cuối file, không sửa mục cũ; số lab sql trong validate: 95 → 97). `js/data/index-light.js` được sinh lại bằng `node scripts/build-light-index.js` theo nghiệm thu.
- Hai ý được giao gần như nguyên văn đã có ở các vòng trước (thống kê lỗi thời/Nested Loop: lab-sql-044, 060, 066, 072, 078, 094; idle in transaction/bloat: lab-sql-045, 061, 067, 073, 083, 095) nên chọn góc chưa có: (096) `default_statistics_target = 1` ở mức database khiến ANALYZE chạy mỗi đêm vẫn chỉ lấy mẫu 300 dòng, histogram 2 mốc, MCV trống — ước lượng 6.297 vs thực tế 1.800.000, sửa bằng đặt lại target 100 + `SET STATISTICS 500` theo cột + scale_factor theo bảng; (097) phiên idle giữ khoá dòng đối soát dùng chung gây hàng đợi khoá 214 phiên (chết vì chờ khoá, CPU 12%) — truy vết bằng pg_stat_activity/pg_locks, xử lý bằng đối chiếu ref với ngân hàng rồi `pg_terminate_backend` (phân biệt `pg_cancel_backend` vô dụng với phiên idle), dài hạn máy trạng thái + timeout.
- Nghiệm thu: `node --check js/data/labs-sql-2.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo cũ của file khác về related/search index, không thuộc task này); `node scripts/check-owned.js tasks/T3745-auto-labs-sql.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3745R)
