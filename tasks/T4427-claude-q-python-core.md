# T4427 — 12 câu Python 3.10 từ cơ bản đến nâng cao + pandas/NumPy/Polars + python-oracledb

Status: DONE
Agent: claude
Owns: `js/data/q-python.js`

## Việc cần làm
Thêm python-001 → python-012 (topic `python`):
1. (mid) Kiểu dữ liệu, mutable vs immutable, tham chiếu, default argument mutable — bẫy hay gặp với dev Java.
2. (mid) list/dict/set comprehension, generator, iterator, yield — xử lý file/dữ liệu lớn không tràn RAM.
3. (senior) Decorator, context manager (with), closure — ứng dụng: retry, đo thời gian, quản lý connection Oracle.
4. (senior) GIL, threading vs multiprocessing vs asyncio — chọn gì cho I/O DB, cho CPU-bound biến đổi dữ liệu.
5. (senior) Type hints 3.10 (X | Y, match-case, dataclass, Protocol), mypy — viết code data pipeline dễ bảo trì.
6. (mid) pandas cơ bản → nâng cao: DataFrame, index, merge/join, groupby/agg, pivot; bẫy SettingWithCopy, dtype object.
7. (senior) NumPy: vectorization, broadcasting, dtype, vì sao nhanh hơn vòng lặp Python; khi nào dùng.
8. (senior) Polars vs pandas: kiến trúc Arrow, lazy vs eager, query optimizer (predicate/projection pushdown), đa luồng; bảng so sánh, khi nào chọn.
9. (senior) Polars expression API nâng cao: with_columns, group_by().agg, window (over), join (asof), streaming với scan_parquet/scan_csv; dịch một query SQL có window function sang Polars.
10. (senior) python-oracledb: thin vs thick, connection pool, bind variables, arraysize/prefetchrows, fetch hàng triệu dòng theo batch vào Polars (pl.read_database hoặc fetchmany → DataFrame), executemany khi ghi.
11. (lead) Tối ưu hiệu năng pipeline Python: profiling (cProfile, py-spy), memory (dtype, categorical, chunk), tránh apply/iterrows; số liệu trước/sau.
12. (senior) Đóng gói và chất lượng code: venv/poetry/uv, pyproject, logging, pytest (fixture, parametrize), test pipeline dữ liệu bằng DataFrame nhỏ.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuyển sang vị trí **Senior Python Data** (migrate SQL Oracle sang Python 3.10 + Polars, python-oracledb, Hadoop trên cloud, dùng AI; nghiệp vụ chuỗi cung ứng). Code Python đặt trong khối ~~~text (validator chưa có lang python) hoặc ~~~bash cho lệnh; ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Python 3.10, pandas 2.x, NumPy 1.26/2.x, Polars 1.x (API hiện hành: group_by, with_columns, pl.col, LazyFrame.collect, scan_parquet; KHÔNG dùng groupby cũ), python-oracledb (thin mode mặc định), Oracle 19c. Không chắc thì viết mức nguyên lý.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), ví dụ code, bảng so sánh, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip:. 3000–5000 ký tự, follow 2–3. Tỉ lệ level ~25% mid / 55% senior / 20% lead.

## Nghiệm thu
`node --check js/data/q-python.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4427-claude-q-python-core.md` → OK. Xong: `Status: DONE`.

## Notes
- 2026-12-23 (claude): thêm python-001..012 (3 mid / 8 senior / 1 lead theo đúng danh sách task), 4.6–5.7k ký tự mỗi câu; validate OK, check-owned OK.
