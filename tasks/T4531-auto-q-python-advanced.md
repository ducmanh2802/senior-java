# T4531 — 10 câu Python nâng cao: hiệu năng, Polars/pandas sâu, ETL: python-031..040

Status: DONE
Agent: (free)
Owns: `js/data/q-python.js`
After: T4530

## Bối cảnh
Đã có python-001..030 (T4530 thêm 021..030). Đọc danh sách id và tiêu đề trước, KHÔNG viết trùng ý.

## Việc cần làm
Thêm python-031 → python-040 (topic `python`):
1. (senior) asyncio sâu: event loop, coroutine, await, gather vs TaskGroup (TaskGroup chỉ có từ 3.11: ghi rõ), timeout; khi nào async có lợi cho truy cập DB (kiểm tra python-oracledb hỗ trợ asyncio từ phiên bản nào trước khi viết).
2. (senior) multiprocessing / concurrent.futures: ProcessPoolExecutor, chi phí pickle, chia chunk, shared memory; vì sao Polars đã đa luồng sẵn nên thường không cần tự chia process.
3. (lead) Bộ nhớ: reference counting và cyclic GC, sys.getsizeof khác dung lượng thật, __slots__; DataFrame 10 triệu dòng tốn bao nhiêu RAM; downcast dtype, Categorical/Enum trong Polars.
4. (senior) pandas 2.x sâu: Copy-on-Write, dtype dùng Arrow (dtype_backend="pyarrow"), groupby transform vs agg, merge với validate= và indicator=; bẫy khoá trùng làm số dòng tăng vọt.
5. (senior) Polars lazy sâu: explain() đọc plan, predicate/projection pushdown, streaming khi dữ liệu lớn hơn RAM (API streaming đổi theo phiên bản Polars 1.x: ghi rõ phiên bản hoặc viết mức nguyên lý), sink_parquet, when/then/otherwise, cột struct/list.
6. (senior) Dịch SQL Oracle phức tạp sang Polars: window function (over), xếp hạng, luỹ kế, pivot/unpivot, logic MERGE upsert (anti-join + concat); đối chiếu kết quả (reconciliation) giữa Oracle và Polars.
7. (senior) NumPy nâng cao: view vs copy, strides, ufunc, np.where / np.select, sai số dấu phẩy động; khi nào không cần NumPy vì Polars đã vector hoá.
8. (lead) Thiết kế pipeline ETL bằng Python: extract (python-oracledb fetch theo batch) → transform (Polars) → load (Parquet/HDFS hoặc Oracle executemany); idempotent, checkpoint, retry, logging, metrics; vẽ ~~~flow.
9. (senior) Parquet / Arrow: lưu theo cột, row group, nén (snappy/zstd), partition kiểu hive, schema evolution; đọc từ HDFS/S3 qua pyarrow (mức nguyên lý).
10. (lead) Dùng AI (LLM) để migrate SQL/PL-SQL sang Python an toàn: chia nhỏ, prompt có ngữ cảnh schema, test đối chiếu bằng golden dataset, review, rủi ro hallucination; quy trình có số liệu.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns và chỉ THÊM. Không commit. Dùng công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuẩn bị phỏng vấn vị trí **Senior Python Data**: migrate SQL Oracle sang Python 3.10 + Polars/pandas/NumPy, python-oracledb, Hadoop trên cloud, CI/CD cơ bản, dùng AI; nghiệp vụ chuỗi cung ứng (nhập xuất kho, đơn hàng, tồn kho, mua hàng). Lấy ví dụ từ nghiệp vụ này.
- Code Python đặt trong khối ~~~text (validator chưa có lang python), lệnh trong ~~~bash; ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Python 3.10 (ghi rõ khi tính năng chỉ có từ 3.11/3.12), pandas 2.x, NumPy 1.26/2.x, Polars 1.x (group_by, with_columns, pl.col, LazyFrame.collect; KHÔNG dùng groupby cũ), python-oracledb, Oracle 19c. Không chắc thì viết ở mức nguyên lý, không bịa API, flag hay giá trị mặc định.
- Mỗi đáp án gồm: **Tóm tắt:** (1–2 câu); các mục ### đi sâu (cơ chế, VÌ SAO); ví dụ code; bảng so sánh khi hợp; ### Ví dụ đời thực có số liệu; ### Trả lời mẫu khi phỏng vấn (150–220 từ); kết bằng > Senior tip:. Dài 3000–5000 ký tự; follow 2–3 câu.
- Viết tiếng Việt CÓ DẤU đầy đủ. Không có ký tự backtick, không có `${` trong template literal.

## Nghiệm thu
`node --check js/data/q-python.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4531-auto-q-python-advanced.md` → `check-owned: OK`. Xong: `Status: DONE`, Notes ghi các id đã thêm kèm level.

## Notes
Đã thêm python-031..python-040 (asyncio, multiprocessing, memory, pandas 2.x, Polars lazy, SQL→Polars, NumPy, ETL pipeline, Parquet/Arrow, AI migration). Levels: senior 6, lead 4.
Reviewed-by: kilo (T4531R)
