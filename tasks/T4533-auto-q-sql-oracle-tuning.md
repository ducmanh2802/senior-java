# T4533 — 10 câu đọc hiểu và tối ưu SQL Oracle phức tạp: sql-180..189

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
After: T4532

## Bối cảnh
q-sql.js đã có tới sql-179 (T4532 thêm 170..179). Đọc danh sách id và tiêu đề trước, KHÔNG viết trùng ý.

## Việc cần làm
Thêm sql-180 → sql-189 (topic `sql`), ví dụ lấy từ hệ thống kho/đơn hàng có bảng lớn (stock_movements 2 tỷ dòng, sales_orders 300 triệu dòng):
1. (senior) Đọc execution plan: EXPLAIN PLAN vs DBMS_XPLAN.DISPLAY_CURSOR (hint gather_plan_statistics, format ALLSTATS LAST), so E-Rows với A-Rows, thứ tự thực thi các bước, phần Predicate Information (access vs filter).
2. (senior) Access path và phương thức join: full table scan, index range/unique/skip scan, nested loops vs hash join vs sort merge; khi nào optimizer chọn sai và vì sao.
3. (senior) Index: B-tree, composite (thứ tự cột), function-based, bitmap (vì sao không dùng cho OLTP ghi nhiều), invisible index; index bị bỏ qua do bọc hàm hoặc ép kiểu ngầm (VARCHAR2 so với NUMBER).
4. (senior) Thống kê: DBMS_STATS, histogram, thống kê cũ làm ước lượng cardinality sai rồi ra plan tệ; bind peeking và adaptive cursor sharing.
5. (lead) Partitioning: range/list/hash/interval, partition pruning, local vs global index; thiết kế cho bảng giao dịch kho 2 tỷ dòng và quy trình xoá dữ liệu cũ.
6. (senior) Viết lại query chậm: subquery tương quan → join hoặc analytic function, OR → UNION ALL, EXISTS vs IN, bỏ SELECT *, scalar subquery caching.
7. (senior) DML lớn: xoá/cập nhật hàng trăm triệu dòng: chia lô theo khoá, CTAS rồi đổi tên bảng, parallel DML, chi phí undo/redo, lưu ý NOLOGGING với backup.
8. (lead) Đọc hiểu query legacy 200 dòng (nhiều tầng subquery, DECODE lồng nhau): tách thành CTE, vẽ luồng dữ liệu, viết test đối chiếu kết quả trước khi migrate sang Python.
9. (senior) Hint và SQL Plan Management: khi nào được dùng hint (LEADING, USE_HASH, INDEX), rủi ro khi nâng cấp phiên bản; SQL profile / SQL plan baseline ở mức nguyên lý.
10. (senior) Tìm SQL tốn tài nguyên: AWR/ASH, V$SQL (elapsed_time, buffer_gets, executions), SQL Monitor; quy trình tuning có số liệu trước/sau.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns và chỉ THÊM. Không commit. Dùng công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuẩn bị phỏng vấn vị trí **Senior Python Data**, yêu cầu đọc hiểu và tối ưu SQL Oracle phức tạp, rồi migrate sang Python 3.10 + Polars.
- SQL đặt trong khối ~~~sql; plan đặt trong ~~~text và đúng định dạng DBMS_XPLAN (cột Id, Operation, Name, Rows, Bytes, Cost; với ALLSTATS LAST: Starts, E-Rows, A-Rows, A-Time, Buffers). Code ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Oracle 19c (ghi rõ khi tính năng chỉ có ở bản khác hoặc cần license riêng như Diagnostics Pack cho AWR/ASH). Không chắc thì viết ở mức nguyên lý.
- Mỗi đáp án gồm: **Tóm tắt:** (1–2 câu); các mục ### đi sâu (cơ chế, VÌ SAO); ví dụ; bảng so sánh khi hợp; ### Ví dụ đời thực có số liệu; ### Trả lời mẫu khi phỏng vấn (150–220 từ); kết bằng > Senior tip:. Dài 3000–5000 ký tự; follow 2–3 câu.
- Viết tiếng Việt CÓ DẤU đầy đủ. Không có ký tự backtick, không có `${` trong template literal.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4533-auto-q-sql-oracle-tuning.md` → `check-owned: OK`. Xong: `Status: DONE`, Notes ghi các id đã thêm kèm level.

## Notes
Đã thêm sql-180..189 (10 câu) vào js/data/q-sql.js: sql-180..189. sql-180 plan, sql-181 access path/join, sql-182 index, sql-183 stats, sql-184 partitioning, sql-185 query rewrite, sql-186 DML lớn, sql-187 legacy query, sql-188 hint/SPM, sql-189 AWR/ASH. Level: senior (180,181,182,183,185,186,188,189), lead (184,187).
Reviewed-by: kilo (T4533R)
