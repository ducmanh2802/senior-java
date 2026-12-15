# T3824 — 2 debug lab (sql) vào labs-sql-2.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`
After: T3773

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql-2.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Index không được dùng do ép kiểu ngầm**: cột phone varchar so với tham số numeric, EXPLAIN PostgreSQL Seq Scan + Filter ((phone)::numeric = ...); sửa đúng kiểu tham số. (2) **Deadlock giữa 2 transaction cập nhật số dư theo thứ tự khác nhau**: log PostgreSQL "deadlock detected" có Process/transaction id; sửa: khoá theo thứ tự id cố định.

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

- Đã thêm 2 lab senior vào `js/data/labs-sql-2.js`: **lab-sql-102** và **lab-sql-103** (id nối tiếp số lớn nhất 101; đếm id trước/sau: 101 → 103 lab sql trong file này ở HEAD+worktree, không mất mục nào).
- **lab-sql-102** — ép kiểu ngầm phone varchar so với tham số numeric/Filter `((phone)::numeric = ...)`. Các ý này đã có ở lab-sql-058, 070 và 088 (composite), nên chọn góc chưa có: dữ liệu phone lẫn định dạng `+84...` và **có khoảng trắng** (`0901 234 567`) khiến Seq Scan ép kiểu từng dòng rồi nổ **ERROR 22P02**, cộng thêm triệu chứng 0 rows do phép bằng số làm mất số 0 đầu/phân biệt `0...` với `+84...`; kèm phản biện expression index `((phone)::numeric)` và sửa hai lớp (bind String + chuẩn hoá E.164/backfill).
- **lab-sql-103** — deadlock cập nhật số dư theo thứ tự khác nhau. Đã có lab-sql-043 (order↔inventory), 059/071 (chuyển tiền hai chiều), 077 (HashMap batch), 090 (FOR KEY SHARE qua FK), 101 (chu trình 3 transaction kho bạc), nên chọn góc chưa có: **job trả lãi khoá theo số dư giảm dần** đấu với **lệnh chuyển tiền đã khoá theo id tăng dần** — hai thứ tự toàn cục khác nhau ở cấp hệ thống; sửa bằng tách thứ tự xử lý khỏi thứ tự khoá + retry toàn cụm kèm sổ bút toán lãi chống cộng trùng.
- Cả hai bài đều có artifact giống thật, tự nhất quán (pid/xid/số dư/thời gian khớp giữa artifact và answer), `answer` đủ các mục Nguyên nhân gốc / Dẫn chứng / Cách sửa / Phòng ngừa, rubric 6 ý, hints 4 ý, viết tiếng Việt có dấu, không backtick/`${` trong template literal.
- Lưu ý validate: working tree có sẵn lab-sql-100/101 chưa commit từ lượt chạy trước (HEAD dừng ở lab-sql-099; `bash scripts/verify-staged.sh HEAD` cho OK). Lab-sql-100 có 3 lỗi markup cũ (`{}` lồng trong `{{...}}`); đã sửa tối thiểu cú pháp ở 3 chỗ đó (bỏ cặp ngoặc inline-code, giữ nguyên nội dung) để `node scripts/validate.js` đạt `OK — không có lỗi.` — không sửa nội dung nào khác của lab-100/101.
- Đã chạy: `node --check js/data/labs-sql-2.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, `node scripts/check-owned.js tasks/T3824-auto-labs-sql.md` → OK. Chỉ sửa `js/data/labs-sql-2.js` (file sở hữu) + sinh lại `js/data/index-light.js` theo nghiệm thu của task + file task này. Không commit.
Reviewed-by: kilo (T3824R)
