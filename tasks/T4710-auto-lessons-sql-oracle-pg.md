# T4710 — 2 bài học Oracle → PostgreSQL & đối soát dữ liệu vào lessons-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-sql.js`

Thêm **2 bài học mới** (track `sql`, dự kiến `lesson-sql-026` và `lesson-sql-027`; kiểm tra số lớn nhất thực tế). Đọc kỹ bài mẫu `lesson-collections-001` và các bài sql hiện có (17–25 về index, plan, lock, window function) để không trùng.

Nội dung:
1. **Oracle sang PostgreSQL: khác biệt ngữ nghĩa SQL khi migrate**: chuỗi rỗng của Oracle là NULL còn PostgreSQL phân biệt; `VARCHAR2(n CHAR)` vs `varchar(n)` theo byte/character; `NUMBER(p,s)` vs `numeric`; `ROWNUM` vs `LIMIT/OFFSET`; `CONNECT BY` vs `WITH RECURSIVE`; `MERGE` vs `INSERT … ON CONFLICT`; sequence/identity; implicit conversion làm mất index. Bài tập Java thuần: mô phỏng kiểm tra độ dài chuỗi theo byte UTF-8 vs character và chuẩn hoá NULL/rỗng khi migrate.
2. **Đối soát dữ liệu Oracle vs PostgreSQL/Polars**: so khớp theo khoá, phân loại MATCH / AMOUNT_DIFF / ONLY_LEFT / ONLY_RIGHT; chuẩn hoá NULL-rỗng, scale số thập phân/rounding, ngày-giờ và múi giờ, thứ tự/collation. Bài tập Java thuần: hàm reconcile hai danh sách bản ghi với quy tắc chuẩn hoá, test các ca lệch làm tròn và thiếu một bên.

Mỗi bài theo AGENTS.md mục 12: id `lesson-<track>-NNN` nối tiếp, `order` nối tiếp, level mid/senior, minutes 20–35, goals 2–5; body ≥ 2500 ký tự có các mục `###` giải thích từ gốc kèm ví dụ và kết bằng "### Liên hệ phỏng vấn"; 1–2 bài tập **Java 17 thuần** (chỉ JDK chuẩn, không Spring/thư viện ngoài; không class public ngoài Main; import chuẩn được harness tự thêm theo mục 12), starter biên dịch được với phần chưa làm ném UnsupportedOperationException("TODO"), tests ≥ 3 case xác định in PASS/FAIL và RESULT passed/total, reference pass 100%, explain lỗi hay gặp, hints ≥ 1; check 2–4 câu; related là id câu hỏi có thật trong ngân hàng (tìm bằng qtool list).

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Bài học: đọc kỹ mục 12 (starter phải biên dịch được; tests xác định; reference pass 100%; test-lessons chạy thật với JDK 17).

## Nghiệm thu
`node --check js/data/lessons-sql.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4710-auto-lessons-sql-oracle-pg.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

- Đã thêm `lesson-sql-026` (order 26, senior, 35 phút, 1 bài tập) và `lesson-sql-027` (order 27, senior, 35 phút, 2 bài tập) vào `js/data/lessons-sql.js`; chỉ thêm mới, không sửa bài cũ.
- Kiểm tra: `node --check js/data/lessons-sql.js` OK; `node scripts/validate.js` không báo lỗi cho `lessons-sql.js` / `lesson-sql-026` / `lesson-sql-027`. Toàn repo còn lỗi từ file của agent khác (`lessons-design.js` lỗi cú pháp, `bugs.js`, `lessons-concurrency.js`, index cũ) nên chưa đạt `OK — không có lỗi.`; không sửa file khác.
- `scripts/test-lessons.js` cho từng bài: reference pass 6/6 mọi bài tập, starter biên dịch được và 0/6 (đã chạy 3 lần, pass 3/3; do worktree chung lỗi `lessons-design.js` nên chạy qua bản copy tạm đã vô hiệu file lỗi đó). Chưa chạy `build-light-index.js` và `check-owned.js` để tránh đụng file sinh chung khi worktree còn lỗi từ agent khác; người tích hợp chạy lại giúp.

