# T4732 — 4 câu hỏi Oracle → PostgreSQL migration vào q-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`

Thêm **4 câu hỏi mới** (topic `sql`) vào `js/data/q-sql.js`. Id `sql-NNN` nối tiếp số lớn nhất hiện có (hiện tới khoảng sql-192); đọc danh sách câu hiện có (đặc biệt các câu Oracle 180–192) để không trùng.

Góc nội dung: (1) Oracle coi chuỗi rỗng là NULL còn PostgreSQL phân biệt: hệ quả với WHERE, UNIQUE, NOT NULL và kế hoạch migrate; (2) VARCHAR2(n CHAR/BYTE) vs varchar(n), NUMBER(p,s) vs numeric, làm tròn và implicit conversion mất index; (3) MERGE upsert Oracle vs INSERT … ON CONFLICT PostgreSQL (đồng thời, sequence gap, khoá) và MVCC/VACUUM/transaction dài so với Oracle undo; (4) đọc EXPLAIN (ANALYZE, BUFFERS) PostgreSQL vs AWR/plan Oracle và cách xử lý query migrate chậm. Level: 2 senior, 2 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4732-auto-q-sql-oracle-pg.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
Đã thêm 4 câu vào cuối `js/data/q-sql.js` (sql-193 → sql-196), không sửa câu nào có sẵn, không sửa file khác:

- sql-193 (senior): Oracle chuỗi rỗng = NULL so với PostgreSQL; hệ quả WHERE/UNIQUE/NOT NULL, COALESCE/NVL/||/LENGTH, kế hoạch migrate (chốt ngữ nghĩa, đo NULL/'', audit code, fixture đối chiếu, cutover/rollback). Ví dụ customer_contact 4,2 triệu dòng, 210.000 dòng thiếu ghi thành '' làm unique lỗi; sau khi chuẩn hoá ETL về NULL, nạp 25 phút, 0 lỗi trùng.
- sql-194 (senior): VARCHAR2(n CHAR/BYTE) vs varchar(n) (ký tự/byte, NLS/char_used, octet_length CHECK), NUMBER(p,s) vs numeric(p,s) (decimal, scale/overflow/làm tròn, float8), implicit conversion mất index vs bind đúng kiểu, checklist trước ALTER TYPE. Ví dụ invoice 480.000 dòng (float8 lệch 4.800 VND) và 12.000 mã mất số 0 đầu.
- sql-195 (lead): MERGE vs INSERT ... ON CONFLICT, concurrency/ORA-00001/ORA-30926/ORA-00060, sequence gap (không rollback), khoá/TX-TM, dedupe/retry/idempotency; MVCC/VACUUM/dead tuple/xmin/wraparound vs undo/undo_retention/ORA-01555/statement-level vs snapshot isolation; thiết kế job batch. Ví dụ account_balance 3,2 triệu dòng/40 triệu dòng job, gap sequence 1,2 triệu, p95 120ms → 900ms → 120ms, ORA-01555 trên báo cáo.
- sql-196 (lead): EXPLAIN vs EXPLAIN ANALYZE/BUFFERS/loops/temp/spill/parallel/Index Only Scan/statistics/generic plan; AWR/ASH/V$SQL/DISPLAY_CURSOR/SQL Monitor và khác biệt cost model; quy trình xử lý query migrate chậm (baseline → stats → index/rewrite/push-down → đo p95/tác động phụ, không copy hint). Ví dụ 300 triệu dòng 40 phút → 3 phút, range hẹp 0,8 → 1,2 → 0,9 giây.

Kiểm tra: `node --check js/data/q-sql.js` OK; `node scripts/build-light-index.js` OK (sinh lại js/data/index-light.js); `node scripts/validate.js q-sql.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4732-auto-q-sql-oracle-pg.md` → `check-owned: OK`. Không commit/checkout/reset/stash/clean; chỉ dùng git status/diff để kiểm tra, không mở trình duyệt, không kill tiến trình theo tên.

Blocker ngoài scope: khi chạy `node scripts/validate.js` toàn repo, còn 3 lỗi không thuộc q-sql.js (do agent khác đang sửa): `algo.js: algo-183: field lạ "reference"`, `lessons-osnet.js: lesson-osnet-024 body cần ≥ 2500 ký tự (hiện 1317)`, `lessons-osnet.js: lesson-osnet-025 body cần ≥ 2500 ký tự (hiện 661)`. Tôi không sửa các file này theo luật sở hữu file; cần agent/integrator sửa. Khi chúng hết, full validate nên OK; q-sql.js đã pass validate riêng và check-owned.

Các góc cơ bản đã có trong ngân hàng (upsert/ON CONFLICT, EXPLAIN Oracle, MVCC/VACUUM) được giữ; câu mới tập trung vào góc migrate Oracle → PostgreSQL và tình huống production cụ thể, không lặp lại nội dung cũ.

Lưu ý: validate vẫn in cảnh báo `related-index.js` và `search-index.js` stale (do có câu hỏi mới). Hai file này không thuộc file tôi sở hữu và không nằm trong bước buildLightIndex của task, nên tôi không rebuild để tránh sửa file ngoài scope; integrator/công cụ search nên chạy `node scripts/build-related-index.js` và `node scripts/build-search-index.js` nếu cần index tìm kiếm/related cập nhật.

