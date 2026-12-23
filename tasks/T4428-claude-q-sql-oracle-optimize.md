# T4428 — 10 câu SQL Oracle: đọc hiểu và tối ưu query phức tạp, chuyển sang Polars

Status: DONE
Agent: claude
Owns: `js/data/q-sql.js`

## Việc cần làm
Thêm sql-160 → sql-169 (topic `sql`), bối cảnh dữ liệu chuỗi cung ứng (orders, order_lines, inventory, stock_movements, purchase_orders, suppliers, warehouses):
1. (mid) Đọc hiểu một query 60 dòng nhiều tầng subquery/CTE: phương pháp bóc tách từ trong ra, viết lại bằng WITH cho dễ đọc.
2. (senior) Analytic functions Oracle: ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, SUM() OVER (PARTITION BY … ORDER BY … ROWS BETWEEN): tồn kho lũy kế theo ngày; dịch sang Polars (cum_sum().over).
3. (senior) Đọc EXPLAIN PLAN / DBMS_XPLAN.DISPLAY_CURSOR: access path (FULL, INDEX RANGE SCAN), join method (NESTED LOOPS, HASH JOIN), cardinality ước lượng vs thực tế (A-Rows vs E-Rows).
4. (senior) Index trong Oracle: B-tree, composite (thứ tự cột), function-based, bitmap (khi nào không dùng cho OLTP); vì sao query không dùng index (hàm trên cột, implicit conversion, OR, LIKE '%x').
5. (senior) Thống kê và optimizer: DBMS_STATS, histogram, bind peeking/adaptive cursor sharing, bind variables vs literal (hard parse); dấu hiệu plan đổi đột ngột.
6. (senior) Partitioning (range/list/hash, interval), partition pruning cho bảng stock_movements hàng trăm triệu dòng; local vs global index.
7. (senior) CONNECT BY / recursive WITH: cây BOM (bill of materials) nhiều cấp; chuyển sang Python thế nào.
8. (mid) MERGE, NVL/NVL2/COALESCE, DECODE vs CASE, ROWNUM vs FETCH FIRST, xử lý NULL và ngày (TRUNC, ADD_MONTHS) — bẫy khi chuyển sang Polars/Python.
9. (lead) Quy trình tối ưu một báo cáo tồn kho chạy 25 phút xuống < 1 phút: đo, đọc plan, sửa (index, rewrite, partition, materialized view), kiểm chứng kết quả không đổi.
10. (lead) Quyết định đẩy tính toán ở Oracle hay kéo về Polars: khối lượng dữ liệu, mạng, tài nguyên, tính đúng; bảng trade-off.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuyển sang vị trí **Senior Python Data** (migrate SQL Oracle sang Python 3.10 + Polars, python-oracledb, Hadoop trên cloud, dùng AI; nghiệp vụ chuỗi cung ứng). Code Python đặt trong khối ~~~text (validator chưa có lang python) hoặc ~~~bash cho lệnh; ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Python 3.10, pandas 2.x, NumPy 1.26/2.x, Polars 1.x (API hiện hành: group_by, with_columns, pl.col, LazyFrame.collect, scan_parquet; KHÔNG dùng groupby cũ), python-oracledb (thin mode mặc định), Oracle 19c. Không chắc thì viết mức nguyên lý.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), ví dụ code, bảng so sánh, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip:. 3000–5000 ký tự, follow 2–3. Tỉ lệ level ~25% mid / 55% senior / 20% lead.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4428-claude-q-sql-oracle-optimize.md` → OK. Xong: `Status: DONE`.

## Notes
- claude: thêm sql-160..169 (Oracle 19c + Polars, chuỗi cung ứng; 2 mid, 6 senior, 2 lead), 4.5–5k ký tự mỗi câu; validate OK.
