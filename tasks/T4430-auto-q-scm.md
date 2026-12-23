# T4430 — 10 câu nghiệp vụ chuỗi cung ứng: kho, tồn kho, đơn hàng, mua hàng (kèm SQL/Python)

Status: DONE
Agent: claude
Owns: `js/data/q-scm.js`

## Việc cần làm
Thêm scm-001 → scm-010 (topic `scm`). Mỗi câu: giải thích nghiệp vụ rõ cho người chưa làm SCM, mô hình dữ liệu (bảng, cột chính), một query SQL hoặc đoạn Polars minh hoạ, bẫy dữ liệu thực tế.
1. (mid) Tổng quan luồng chuỗi cung ứng: mua hàng → nhập kho → tồn kho → đơn bán → xuất kho → giao hàng; các chứng từ (PO, GRN, SO, DO, invoice).
2. (mid) Nhập kho (inbound/goods receipt): nhận theo PO, nhận thiếu/thừa, QC, putaway; dữ liệu stock_movements.
3. (mid) Xuất kho (outbound): picking, packing, shipping; FIFO, FEFO (hạn dùng), LIFO; ví dụ chọn lô theo FEFO bằng SQL.
4. (senior) Tồn kho: on-hand, reserved, available (ATP), in-transit; tính tồn tại thời điểm bất kỳ từ sổ chuyển động (event sourcing) vs snapshot.
5. (senior) Định giá tồn kho: bình quân gia quyền, FIFO; ảnh hưởng tới báo cáo giá vốn.
6. (senior) Quản lý đơn hàng: vòng đời trạng thái, giữ hàng (reservation), giao một phần, huỷ/trả hàng; tránh bán vượt tồn (oversell) khi đồng thời.
7. (senior) Mua hàng: reorder point, safety stock, EOQ, lead time; tính đề xuất đặt hàng bằng Polars từ lịch sử bán.
8. (senior) Kiểm kê và chênh lệch tồn: cycle count, điều chỉnh, nguyên nhân sai lệch dữ liệu giữa hệ thống và thực tế.
9. (senior) KPI chuỗi cung ứng: inventory turnover, days of inventory, fill rate, OTIF, tỉ lệ hàng chậm luân chuyển; viết query/Polars tính.
10. (lead) Thiết kế mô hình dữ liệu và báo cáo SCM khi migrate từ Oracle sang Python/data lake: bảng fact/dimension, partition, chốt số cuối kỳ.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuyển sang vị trí **Senior Python Data** (migrate SQL Oracle sang Python 3.10 + Polars, python-oracledb, Hadoop trên cloud, dùng AI; nghiệp vụ chuỗi cung ứng). Code Python đặt trong khối ~~~text (validator chưa có lang python) hoặc ~~~bash cho lệnh; ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Python 3.10, pandas 2.x, NumPy 1.26/2.x, Polars 1.x (API hiện hành: group_by, with_columns, pl.col, LazyFrame.collect, scan_parquet; KHÔNG dùng groupby cũ), python-oracledb (thin mode mặc định), Oracle 19c. Không chắc thì viết mức nguyên lý.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), ví dụ code, bảng so sánh, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip:. 3000–5000 ký tự, follow 2–3. Tỉ lệ level ~25% mid / 55% senior / 20% lead.

## Nghiệm thu
`node --check js/data/q-scm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4430-auto-q-scm.md` → OK. Xong: `Status: DONE`.

## Notes
- claude: thêm scm-001..010 (3 mid, 6 senior, 1 lead), mỗi đáp án 4345–4989 ký tự, dùng lại mô hình bảng của sql-160..169; validate OK.
