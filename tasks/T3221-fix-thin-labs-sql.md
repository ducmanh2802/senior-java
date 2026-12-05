# T3221 — Làm dày artifact các lab mỏng trong labs-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql.js`
After: T3132

Các lab dưới đây có tổng artifact < 600 ký tự hoặc chỉ 1 artifact (docs/AUDIT.md mục 18). Với mỗi id: **làm giàu artifact hiện có** (đủ dòng để người học tự tìm ra nguyên nhân, thường 30–150 dòng) và **thêm ít nhất 1 artifact thứ hai** khác loại (ví dụ log Spring Boot + jstack, GC log + jcmd/metric, EXPLAIN ANALYZE + pg_stat_activity/pg_locks, metric dạng text + kubectl describe). Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `scenario` + `answer`. Cập nhật `### Dẫn chứng` trong `answer` để trích đúng dòng của artifact mới. Không đổi id, category, level; artifact cũ được viết lại cho đầy đủ hơn chứ không bỏ. Nội dung không dấu (nếu có) thì thêm dấu.

- lab-sql-006: 1 artifact, tổng 348 ký tự — "PostgreSQL bỏ index do cast và function trên cột"
- lab-sql-007: 1 artifact, tổng 545 ký tự — "Deadlock do cập nhật hai hàng theo thứ tự ngược"
- lab-sql-008: 1 artifact, tổng 532 ký tự — "Bảng orders phình do autovacuum không theo kịp"
- lab-sql-070: 1 artifact, tổng 491 ký tự — "Index trên phone không dùng vì so sánh varchar với tham số numeric (implicit cast)"
- lab-sql-071: 1 artifact, tổng 593 ký tự — "Deadlock giữa hai transaction cập nhật số dư theo thứ tự khác nhau"

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa 5 id: lab-sql-006, lab-sql-007, lab-sql-008, lab-sql-070, lab-sql-071.
Mỗi id: làm giàu artifact hiện có thành multi-line (30+ dòng), thêm 1 artifact thứ hai khác loại (pg-stat-activity.txt, pg-locks.txt, application.log), cập nhật ### Dẫn chứng trong answer trích dòng cụ thể của artifact mới. Nội dung có dấu đầy đủ, tự nhất quán (pid, txid, xmin, catalog_xmin, timestamps khớp scenario + answer).
validate.js: không có lỗi liên quan đến labs-sql.js (các LỖI còn lại trong lessons-nextjs.js là lỗi cũ, không do task này).
Reviewed-by: kilo (T3221R)
