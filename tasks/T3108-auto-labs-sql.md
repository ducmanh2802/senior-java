# T3108 — 2 debug lab (sql) vào labs-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql.js`
After: T3025

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Index không được dùng do ép kiểu ngầm**: cột phone varchar so với tham số numeric, EXPLAIN PostgreSQL Seq Scan + Filter ((phone)::numeric = ...); sửa đúng kiểu tham số. (2) **Deadlock giữa 2 transaction cập nhật số dư theo thứ tự khác nhau**: log PostgreSQL "deadlock detected" có Process/transaction id; sửa: khoá theo thứ tự id cố định.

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
- Đã thêm 2 lab senior (vòng 7, chọn góc CHƯA có vì 2 ý gốc đã tồn tại: lab-sql-036 ép kiểu phone/numeric, lab-sql-037 deadlock số dư):
  - `lab-sql-076` — ép kiểu ngầm date→timestamp phá composite index (EXPLAIN Seq Scan + Filter `(created_at)::timestamp ...`, Rows Removed 22.418.102, Execution 3121 ms vs 0,6 ms khi truyền đúng kiểu `date`).
  - `lab-sql-077` — deadlock cập nhật số dư theo lô do lặp HashMap (2 transaction khoá tuple 0/14–0/15 theo thứ tự ngược, pid 18422/18423, xid 918244731/918244735).
- Mỗi lab: artifact tự nhất quán, answer đủ 4 mục (Nguyên nhân gốc / Dẫn chứng / Cách sửa / Phòng ngừa), rubric 5 ý, hints 2.
- `node --check js/data/labs-sql.js` OK; `node scripts/build-light-index.js` đã chạy lại; `node scripts/validate.js` → **OK — không có lỗi.** (sql 75→77 bài).
- Chỉ sửa `js/data/labs-sql.js` (chèn trước `);` cuối, chỉ THÊM) + file task này. Không commit.
Reviewed-by: kilo (T3108R)
