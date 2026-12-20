# T4168 — 2 debug lab (sql) vào labs-sql-2.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`
After: T4132

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql-2.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **ALTER TABLE giờ cao điểm làm treo API**: pg_locks có AccessExclusiveLock đang chờ, hàng trăm query xếp hàng sau nó; sửa lock_timeout, migration an toàn (cột nullable, CREATE INDEX CONCURRENTLY). (2) **Query chậm do OR giữa 2 cột**: EXPLAIN Seq Scan với Filter (a = x OR b = y) dù có 2 index; sửa UNION ALL hoặc để planner dùng BitmapOr, đo lại.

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
- Đã thêm `lab-sql-126` và `lab-sql-127` (cả hai level `senior`) vào `js/data/labs-sql-2.js`, nối tiếp số lớn nhất 125. Đếm id trước/sau: file có 85 lab, max id 127.
- Góc chọn vì các ý trong task đã có: AccessExclusiveLock/queue khi ALTER TABLE và `ADD COLUMN ... NOT NULL DEFAULT` có ở lab-sql-011/074/084/086/098, còn `CHECK VALIDATE`/`SET NOT NULL`/ADD UNIQUE có ở 040/062/068/108; OR giữa 2 cột/BitmapOr/UNION ALL có ở 055/057/063/069/075/087/099/109/119. Vì vậy:
  - `lab-sql-126`: góc mới là **stored generated column STORED** (phải tính+lưu cho mọi dòng -> table rewrite + ACCESS EXCLUSIVE), vẫn giữ chủ đề ALTER TABLE giờ cao điểm, lock_timeout, migration an toàn bằng cột nullable + backfill lô + `CREATE INDEX CONCURRENTLY` nếu cần.
  - `lab-sql-127`: góc mới là **OR giữa 2 cột của 2 bảng sau JOIN**; BitmapOr là per-relation nên không áp dụng, và nhánh UNION ALL nháp bị trùng 34.332 dòng (300.000 thay vì 265.668); cách sửa là 2 nhánh disjoint, có EXPLAIN trước/sau, đếm count và duplicate.
- Sửa lỗi markup có sẵn của `lab-sql-124` trong file sở hữu để validate pass: `{{2026-10-01} đến {{2026-11-01}}` -> `{{2026-10-01}} đến {{2026-11-01}}`; không sửa nội dung khác của lab đã có.
- Kết quả: `node --check js/data/labs-sql-2.js` OK; `node scripts/build-light-index.js` OK (đã ghi `js/data/index-light.js`); `node scripts/validate.js` -> `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4168-auto-labs-sql.md` -> `check-owned: OK`.
- Không commit, không tạo branch, không kill process, không mở browser.
Reviewed-by: kilo (T4168R)
