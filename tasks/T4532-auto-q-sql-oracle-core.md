# T4532 — 10 câu SQL Oracle từ nền tảng đến trung cấp: sql-170..179

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`

## Bối cảnh
q-sql.js đã có tới sql-169 (sql-160..169 là SQL cho migrate Oracle sang Python). Đọc danh sách id và tiêu đề trước (grep `id:` và `q:`), KHÔNG viết trùng ý.

## Việc cần làm
Thêm sql-170 → sql-179 (topic `sql`), lấy ví dụ từ nghiệp vụ kho/đơn hàng/mua hàng (bảng ví dụ: items, warehouses, stock_movements, purchase_orders, po_lines, sales_orders):
1. (mid) NULL trong Oracle: NOT IN gặp NULL, chuỗi rỗng '' bị coi là NULL, NVL/NVL2/COALESCE/NULLIF; so sánh với PostgreSQL.
2. (mid) JOIN: inner/left/full/cross; anti-join và semi-join (NOT EXISTS vs NOT IN vs LEFT JOIN … IS NULL); cú pháp (+) cũ của Oracle khi đọc code legacy.
3. (mid) GROUP BY/HAVING, ROLLUP/CUBE/GROUPING SETS và hàm GROUPING() cho báo cáo tồn kho theo kho và theo tháng.
4. (senior) Window function: ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, SUM … OVER (PARTITION BY … ORDER BY … ROWS BETWEEN …), khác nhau giữa ROWS và RANGE; tính tồn kho luỹ kế theo ngày.
5. (senior) CTE và truy vấn đệ quy: WITH, recursive CTE vs CONNECT BY (định mức nguyên vật liệu BOM, cây danh mục), LEVEL, SYS_CONNECT_BY_PATH, NOCYCLE.
6. (senior) MERGE (upsert) trong Oracle: cú pháp, điều kiện ON, lỗi ORA-30926 (unable to get a stable set of rows), so với INSERT … ON CONFLICT của PostgreSQL.
7. (mid) Phân trang: bẫy ROWNUM với ORDER BY, ROW_NUMBER, OFFSET … FETCH FIRST (có từ 12c), keyset pagination khi bảng lớn.
8. (senior) Ngày giờ trong Oracle: DATE vs TIMESTAMP (WITH TIME ZONE), TRUNC, ADD_MONTHS, cộng khoảng thời gian, bẫy NLS_DATE_FORMAT; mang sang Python an toàn.
9. (senior) Transaction và đồng thời trong Oracle: read consistency nhờ undo (không có dirty read), SELECT … FOR UPDATE (NOWAIT / SKIP LOCKED), ORA-01555 snapshot too old, deadlock ORA-00060.
10. (mid) Báo cáo: PIVOT/UNPIVOT, LISTAGG, CASE vs DECODE; viết báo cáo nhập – xuất – tồn theo tháng.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns và chỉ THÊM. Không commit. Dùng công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuẩn bị phỏng vấn vị trí **Senior Python Data**, yêu cầu đọc hiểu và tối ưu SQL Oracle phức tạp, rồi migrate sang Python 3.10 + Polars.
- SQL đặt trong khối ~~~sql, ≤ 30 dòng, có comment; có thể kèm kết quả mẫu trong ~~~text.
- Đúng kỹ thuật: Oracle 19c (ghi rõ khi tính năng chỉ có từ 12c/21c/23ai), so sánh với PostgreSQL 15+ khi hữu ích. Mã lỗi ORA- phải là mã thật. Không chắc thì viết ở mức nguyên lý.
- Mỗi đáp án gồm: **Tóm tắt:** (1–2 câu); các mục ### đi sâu (cơ chế, VÌ SAO); ví dụ SQL; bảng so sánh khi hợp; ### Ví dụ đời thực có số liệu; ### Trả lời mẫu khi phỏng vấn (150–220 từ); kết bằng > Senior tip:. Dài 3000–5000 ký tự; follow 2–3 câu.
- Viết tiếng Việt CÓ DẤU đầy đủ. Không có ký tự backtick, không có `${` trong template literal.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4532-auto-q-sql-oracle-core.md` → `check-owned: OK`. Xong: `Status: DONE`, Notes ghi các id đã thêm kèm level.

## Notes
Đã thêm 10 câu sql-170..179 vào js/data/q-sql.js (chỉ thêm, không sửa câu cũ):
sql-170 mid (NULL/'' trong Oracle, NOT IN, NVL/NVL2/COALESCE/NULLIF, PostgreSQL);
sql-171 mid (JOIN 5 kiểu, anti/semi-join, điều kiện ON vs WHERE, cú pháp (+));
sql-172 mid (GROUP BY/HAVING, ROLLUP/CUBE/GROUPING SETS, GROUPING);
sql-173 senior (window ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, SUM OVER, ROWS vs RANGE, tồn luỹ kế);
sql-174 senior (recursive WITH vs CONNECT BY, BOM nhiều cấp, LEVEL/SYS_CONNECT_BY_PATH/NOCYCLE/CYCLE/SEARCH, Polars);
sql-175 senior (MERGE upsert, ORA-30926, ON CONFLICT, đồng thời/ORA-00001);
sql-176 mid (ROWNUM trước ORDER BY, OFFSET FETCH FIRST 12c+, ROW_NUMBER, keyset, trang sâu/dữ liệu đổi);
sql-177 senior (DATE vs TIMESTAMP/TIMESTAMP WITH TIME ZONE, TRUNC, ADD_MONTHS cuối tháng, INTERVAL, NLS_DATE_FORMAT, Python);
sql-178 senior (READ COMMITTED/undo, FOR UPDATE NOWAIT/SKIP LOCKED, ORA-01555, ORA-00060, chuyển kho);
sql-179 mid (PIVOT/UNPIVOT, LISTAGG/ORA-01489, CASE vs DECODE, báo cáo nhập-xuất-tồn, grain/fan-out).
Đã chạy `node scripts/build-light-index.js`, `node scripts/validate.js` -> `OK — không có lỗi.`, và `node scripts/check-owned.js tasks/T4532-auto-q-sql-oracle-core.md` -> `check-owned: OK`. Không commit, không sửa file ngoài phạm vi (chỉ sinh js/data/index-light.js theo luật).
Reviewed-by: kilo (T4532R)
