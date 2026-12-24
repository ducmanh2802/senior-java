# T4573 — 2 debug lab (sql) vào labs-sql-2.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`
After: T4536

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql-2.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **ALTER TABLE giờ cao điểm làm treo API**: pg_locks có AccessExclusiveLock đang chờ, hàng trăm query xếp hàng sau nó; sửa lock_timeout, migration an toàn (cột nullable, CREATE INDEX CONCURRENTLY). (2) **Query chậm do OR giữa 2 cột**: EXPLAIN Seq Scan với Filter (a = x OR b = y) dù có 2 index; sửa UNION ALL hoặc để planner dùng BitmapOr, đo lại.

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

- Đã thêm `lab-sql-134` và `lab-sql-135` (level `senior`) vào `js/data/labs-sql-2.js`. Max id trước là 133, sau là 135; file có 87 lab. Chỉ thêm, không sửa nội dung lab 133 (chỉ đổi ký tự đóng `}` thành `},` để nối mục mới).
- Chọn góc chưa có vì các tình huống mô tả đã có trong file: ALTER/lock ở 050/068/074/086/098/126, OR/UNION ALL/BitmapOr ở 051/057/063/069/075/087/099/109/127.
  - `134`: `ADD COLUMN` nullable trên parent phân vùng 365 partition — "metadata-only" vẫn cần ACCESS EXCLUSIVE trên parent và từng partition; job batch giữ transaction 21 phút trên partition 2026-12-13 gây lock convoy 17m45s. Cách sửa gồm `lock_timeout`/autocommit/retry, xử lý transaction dài, và sau khi có cột: `CREATE INDEX CONCURRENTLY` từng partition + `ATTACH PARTITION`, backfill batch, CHECK NOT VALID/VALIDATE, SET NOT NULL.
  - `135`: OR nằm trong câu UPDATE login (không phải báo cáo SELECT) — bulk load 9,2 triệu dòng không ANALYZE làm planner chọn Seq Scan 12,4 triệu dòng/1,872 giây dù có 2 index; artifact sau ANALYZE cho BitmapOr 0,452 ms, viết lại CTE `ids` `UNION ALL` + `UPDATE ... FROM ids` 0,512 ms; kèm deadlock lock-ordering với `sync_marketing` (id ngẫu nhiên) và hướng dài hạn (unique/customer_identifiers, job ORDER BY id/batch/retry 40P01).
- Kiểm tra: `node --check js/data/labs-sql-2.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` -> `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4573-auto-labs-sql.md` -> `check-owned: OK (js/data/labs-sql-2.js)`. Không commit/push, không branch, không kill process theo tên, không mở trình duyệt.
- `build-light-index.js` đã ghi lại `js/data/index-light.js` (file sinh ra); diff gồm lab 134/135 của tôi và một số mục bài học/bug do agent khác trong worktree chung. Integrator nên review/regenerate file này như thường khi merge.
Reviewed-by: kilo (T4573R)
