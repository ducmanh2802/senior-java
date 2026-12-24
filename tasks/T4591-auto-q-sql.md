# T4591 — 3 câu hỏi Senior Java (sql) vào q-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`
After: T4565

Thêm **3 câu hỏi phỏng vấn mới** (topic: sql) vào `js/data/q-sql.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-sql.js`); đọc danh sách để **không trùng ý**.

Chủ đề: đọc kế hoạch thực thi Oracle khi migrate: DBMS_XPLAN.DISPLAY_CURSOR với ALLSTATS LAST (so E-Rows và A-Rows để tìm ước lượng sai), bind peeking và adaptive cursor sharing, hint cũ trong SQL legacy (/*+ PARALLEL */, /*+ INDEX */) nên giữ hay bỏ khi chuyển sang Polars/DuckDB; dùng số liệu plan để chọn bảng nào kéo về theo lô.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 3 câu, id nối tiếp max cũ 189 → 190-192 (file có khoảng trống 113-118 từ dữ liệu cũ, không sửa):
- `sql-190` (senior): bind peeking + adaptive cursor sharing + child cursor/V$SQL/DBMS_XPLAN ALLSTATS LAST. Góc chưa có ở sql-180 (sql-180 đọc plan chung, không đi sâu ACS/child per bind).
- `sql-191` (lead): hint legacy Oracle (`PARALLEL`, `INDEX`, `LEADING`/`USE_HASH`) giữ hay bỏ khi migrate sang DuckDB/Polars, quy trình inventory/baseline/phân loại/CI + SPM. Góc chưa có ở sql-188 (sql-188 nói hint/SPM chung, không migration engine mới).
- `sql-192` (senior): dùng A-Rows/Starts/Buffers/A-Time/TEMP để chọn batch/partition/keyset và khi đổi chiến lược khi nạp 2,1 tỷ dòng Oracle → DuckDB. Góc chưa có ở sql-169 (169 là push-down vs Polars, không batch sizing).

Kiểm tra: `node --check js/data/q-sql.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (các warning path/assess/related-index/search-index là có sẵn, không lỗi); `node scripts/check-owned.js tasks/T4591-auto-q-sql.md` → `check-owned: OK`. Không commit, không sửa file khác.
Reviewed-by: kilo (T4591R)
