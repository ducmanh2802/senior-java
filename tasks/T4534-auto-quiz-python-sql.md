# T4534 — 20 câu trắc nghiệm Python + SQL Oracle (cơ bản → nâng cao) trong quiz-gaps.js

Status: DONE
Agent: claude
Owns: `js/data/quiz-gaps.js`

## Bối cảnh
quiz-gaps.js đã có qz-python-001..008, qz-sql-107..112, qz-dataeng-001..005, qz-scm-001..005. Trước khi đặt id, grep id lớn nhất của qz-python và qz-sql trên MỌI file `js/data/quiz-*.js` (id phải duy nhất trên toàn bộ dữ liệu).

## Việc cần làm
Thêm 20 câu vào quiz-gaps.js:
- 10 câu `topic: 'python'` (qz-python-009 trở đi): mutable default argument, generator vs list, GIL và chọn thread/process/asyncio, Decimal vs float, pandas SettingWithCopy và Copy-on-Write, merge làm nổ số dòng, Polars lazy và pushdown, group_by().agg vs over, python-oracledb fetch theo batch (arraysize), itertools.groupby phải sort trước.
- 10 câu `topic: 'sql'` (qz-sql tiếp theo): NOT IN gặp NULL, '' là NULL trong Oracle, ROWNUM với ORDER BY, ROWS vs RANGE trong window, MERGE và ORA-30926, CONNECT BY vs recursive CTE, index bị bỏ qua do ép kiểu ngầm, E-Rows vs A-Rows trong DBMS_XPLAN, partition pruning, read consistency và ORA-01555.
- Trộn level (field `level` đặt ngay sau `topic`): khoảng 6 mid / 10 senior / 4 lead. Có 4–6 câu `multi: true`.

## Luật
- Đọc AGENTS.md mục 4 ("Câu trắc nghiệm") và mục 5–6. Chỉ sửa file Owns và chỉ THÊM. Không commit.
- Một đáp án: đúng 4 options không trùng, `answer` 0..3, rải đều vị trí đáp án đúng. Nhiều đáp án: `multi: true`, 4–6 options, `answer` là mảng 2–3 index tăng dần, `q` ghi rõ "(Chọn N)".
- Phương án sai phải hợp lý, dài tương đương phương án đúng (chênh ≤ ~20%), để không đoán được theo độ dài.
- `explain` ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai. Nhắc phương án bằng NỘI DUNG, không bằng chữ cái (options bị xáo khi chạy).
- Code trong khối ~~~text (Python) hoặc ~~~sql. Đúng kỹ thuật: Python 3.10, pandas 2.x, Polars 1.x, python-oracledb, Oracle 19c. Không bịa API.
- Viết tiếng Việt CÓ DẤU đầy đủ. Không có ký tự backtick, không có `${` trong template literal.

## Nghiệm thu
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4534-auto-quiz-python-sql.md` → `check-owned: OK`. Xong: `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 20 câu vào `js/data/quiz-gaps.js` (chỉ thêm 808 dòng, không sửa câu cũ). Id lớn nhất trước đó trên mọi file quiz là qz-python-008 và qz-sql-112, nên câu mới là **qz-python-009..018** (chèn ngay sau qz-python-008) và **qz-sql-113..122** (chèn ngay sau qz-sql-112).
- Level: 6 mid / 10 senior / 4 lead. Có 6 câu `multi: true` (qz-python-012, 013, 016, qz-sql-114, 118, 122). Đáp án đúng rải đều các vị trí; độ dài các phương án chênh nhau ≤ 19%; không câu nào nhắc phương án bằng chữ cái (`App.quizKeepOrder` = false, options vẫn được xáo).
- quiz-gaps.js đã có câu cùng chủ đề (python-001..008, sql-107..112), nên mỗi câu mới đi theo một góc khác để không trùng nội dung:
  - python: 009 default `datetime.now()` + dataclass `default_factory`; 010 trả generator expression từ trong `with` (file đã đóng); 011 `requests.get` chặn event loop (asyncio vs thread/process/GIL); 012 Decimal vs float, `round` half-even, `quantize(ROUND_HALF_UP)`; 013 Copy-on-Write (lazy copy, ChainedAssignmentError); 014 merge many-to-many nổ dòng (`validate="m:1"`, `merge_asof`); 015 vị trí `collect()` quyết định pushdown; 016 thứ tự `group_by` không cố định, `over` giữ dòng hoà max; 017 `fetchmany(n)` không đổi số round-trip, chỉ `arraysize`; 018 `itertools.groupby` chỉ gom phần tử liền kề.
  - sql: 113 NOT IN với cột NULL (phía trái); 114 '' là NULL; 115 ROWNUM trước ORDER BY; 116 ROWS vs RANGE cho 7 ngày lịch; 117 MERGE ORA-30926 do nguồn trùng khoá; 118 CONNECT BY sang recursive WITH (SEARCH/CYCLE); 119 cột DATE với bind TIMESTAMP (INTERNAL_FUNCTION); 120 so E-Rows × Starts với A-Rows; 121 local index với PARTITION RANGE ALL; 122 read consistency và ORA-01555.
- Kiểm chứng: hành vi Python 3.12/pandas 2.3/Polars 1.44 đã chạy thật trong venv tạm (Decimal, generator, asyncio, CoW, merge validate/merge_asof, explain của scan_parquet, group_by, rolling_sum_by, isin với null). python-oracledb (arraysize/prefetchrows, fetch_decimals, connect_async) và lỗi DATE vs bind TIMESTAMP đã đối chiếu tài liệu chính thức. Không thêm refs/seen.
- Checks: `node --check js/data/quiz-gaps.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK — không có lỗi (2 cảnh báo related-index/search-index cũ đến từ file của task khác, hai index này không chứa quiz); `node scripts/check-owned.js tasks/T4534-auto-quiz-python-sql.md` → check-owned: OK.
- Review (Claude, integrator): chạy lại các hành vi Python/pandas 2.3/Polars 1.x (is_in với null đúng từ Polars 1.0 tới 1.44, map_elements vẫn nằm trong SCAN, ROWS/RANGE bằng rolling_sum_by), mọi đáp án đúng. Đã sửa 4 điểm kỹ thuật trong explain: qz-sql-121 tạo global index trùng bộ cột với local index đang VISIBLE sẽ lỗi, nay tạo INVISIBLE rồi đổi visibility; qz-sql-115 keyset pagination thêm vế access `created_at <= :last_ts`; qz-sql-118 nói rõ CYCLE đánh dấu khác CONNECT_BY_ISCYCLE (trả thêm dòng bị lặp); qz-sql-116 ghi rõ dữ liệu bắt đầu từ 01/12 để bảng minh hoạ khớp số.
Reviewed-by: kilo (T4534R)
