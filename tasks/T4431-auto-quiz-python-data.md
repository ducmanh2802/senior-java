# T4431 — 24 câu trắc nghiệm: Python/Polars, SQL Oracle tối ưu, migrate & Hadoop, nghiệp vụ SCM

Status: DONE
Agent: claude
Owns: `js/data/quiz-gaps.js`

## Việc cần làm
Thêm cuối `js/data/quiz-gaps.js` theo AGENTS.md mục 4 (quiz), có `level`:
- 8 câu topic `python`: qz-python-001..008 (mutable default, generator, GIL/asyncio, pandas SettingWithCopy, NumPy broadcasting, Polars lazy/pushdown, group_by/over, python-oracledb fetch batch).
- 6 câu topic `sql`: qz-sql-107..112 (Oracle: đọc plan E-Rows/A-Rows, index không được dùng, bind variable, partition pruning, analytic window frame, NULL trong NOT IN).
- 5 câu topic `dataeng`: qz-dataeng-001..005 (Parquet, small files, reconciliation, incremental extract, idempotent load).
- 5 câu topic `scm`: qz-scm-001..005 (FEFO, ATP, reorder point, safety stock, inventory turnover).
5–6 câu `multi: true` "(Chọn 2)". Đáp án đúng rải đều. explain: vì sao đúng VÀ vì sao từng phương án sai. Code Python trong explain dùng ~~~text.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuyển sang vị trí **Senior Python Data** (migrate SQL Oracle sang Python 3.10 + Polars, python-oracledb, Hadoop trên cloud, dùng AI; nghiệp vụ chuỗi cung ứng). Code Python đặt trong khối ~~~text (validator chưa có lang python) hoặc ~~~bash cho lệnh; ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Python 3.10, pandas 2.x, NumPy 1.26/2.x, Polars 1.x (API hiện hành: group_by, with_columns, pl.col, LazyFrame.collect, scan_parquet; KHÔNG dùng groupby cũ), python-oracledb (thin mode mặc định), Oracle 19c. Không chắc thì viết mức nguyên lý.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), ví dụ code, bảng so sánh, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip:. 3000–5000 ký tự, follow 2–3. Tỉ lệ level ~25% mid / 55% senior / 20% lead.

## Nghiệm thu
`node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4431-auto-quiz-python-data.md` → OK. Xong: `Status: DONE`.

## Notes

- claude: thêm 24 câu (qz-python-001..008, qz-sql-107..112, qz-dataeng-001..005, qz-scm-001..005) cuối quiz-gaps.js, 6 câu multi; validate OK.
