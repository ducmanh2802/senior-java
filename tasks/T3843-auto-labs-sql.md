# T3843 — 2 debug lab (sql) vào labs-sql-2.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`
After: T3824

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql-2.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Báo cáo chậm do thống kê lỗi thời**: EXPLAIN ANALYZE PostgreSQL rows ước lượng 120 nhưng thực tế 1.800.000, chọn Nested Loop; sửa ANALYZE, autovacuum_analyze_scale_factor theo bảng. (2) **Bảng bị bloat do transaction mở lâu**: pg_stat_activity có session "idle in transaction" 6 giờ, n_dead_tup tăng, query chậm dần; sửa idle_in_transaction_session_timeout, sửa code giữ transaction.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 2 lab senior vào `js/data/labs-sql-2.js` (đếm lab trong file: 57 → 59, không mất mục nào):
  - `lab-sql-106` — Merchant lớn mới onboarding làm lệch phân bố: thống kê 3 ngày tuổi vẫn sai, planner ước 54 dòng thực tế 61.236. Góc chưa có: hai ý được giao gần như nguyên văn đã tồn tại ở `lab-sql-066` (stale 21 ngày, Nested Loop 120 vs 1,8M) và `lab-sql-044`/`079` (scale factor cao / tắt autovacuum), nên chọn cơ chế khác — phân bố lệch đột ngột do onboarding/backfill SAU lần ANALYZE gần nhất, ngưỡng autoanalyze (920.050 dòng) không chạm vì backfill chỉ 698.412 dòng (7,6%), giá trị mới vắng mặt trong MCV bị gán tần suất mặc định. Cách sửa vẫn gồm ANALYZE + `autovacuum_analyze_scale_factor` theo bảng như yêu cầu, cộng thêm `SET STATISTICS 1000` cho cột merchant_id.
  - `lab-sql-107` — Job JDBC thủ công nuốt exception làm rò connection + transaction chưa đóng: pool cạn dần, bảng invoice phình 9 ngày. Góc chưa có so với `lab-sql-067` (một transaction gọi gateway 6 giờ), `095` (portal FETCH), `097` (một phiên giữ khoá dòng), `105` (hot_standby_feedback): ở đây là rò connection tích luỹ theo đêm do `close()` đặt sau `commit()` trong try và catch không rollback — hậu quả kép lên xmin horizon (bloat) và sổ sách pool HikariCP (phải restart service mới khôi phục). Cách sửa gồm `idle_in_transaction_session_timeout` theo yêu cầu.
- Cả hai lab có artifact tự nhất quán (EXPLAIN ANALYZE với rows ước lượng/thực tế khớp phép tính MCV; pg_stat_activity/log HikariCP đúng thời điểm job), answer đủ bốn mục Nguyên nhân gốc / Dẫn chứng / Cách sửa / Phòng ngừa, rubric 5 ý, hints ≥ 3.
- Ngoài phần thêm mới: file có sẵn một lỗi cú pháp ở đuôi (dòng 8828: `],` + `};` sót sau lab-sql-105, khiến `node --check` lỗi) — đã sửa tối thiểu thành `},` để nối tiếp mảng push; không sửa nội dung lab cũ nào.
- Kiểm tra: `node --check js/data/labs-sql-2.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo index cũ trong output là có từ trước, không phải lỗi). Không commit.
Reviewed-by: kilo (T3843R)
