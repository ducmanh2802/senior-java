# T4432 — 8 câu Python nâng cao + CI/CD cơ bản cho pipeline dữ liệu

Status: DONE
Agent: claude
Owns: `js/data/q-python.js`

## Việc cần làm
Thêm python-013 → python-020 (đọc python-001..012 trước, không trùng):
1. (mid) CI/CD cơ bản cho repo Python: lint (ruff), format, type check (mypy), pytest, coverage; ví dụ workflow GitHub Actions/GitLab CI (~~~yaml).
2. (senior) Đóng gói và triển khai job Python: Docker image nhỏ (multi-stage, slim), biến môi trường, secret (không commit mật khẩu Oracle), phiên bản.
3. (senior) Test pipeline dữ liệu: unit test transform bằng DataFrame nhỏ, polars.testing.assert_frame_equal, test với Oracle giả (fixture/container), test hồi quy so kết quả.
4. (senior) Xử lý lỗi và retry khi đọc Oracle / ghi HDFS: timeout, idempotency, checkpoint batch.
5. (senior) Memory và dữ liệu lớn: Polars streaming, chunk, dtype tối thiểu, Categorical/Enum; khi nào vượt 1 máy.
6. (senior) Concurrency trong Python cho ETL: ThreadPoolExecutor cho I/O (nhiều bảng Oracle), ProcessPoolExecutor cho CPU, asyncio; giới hạn connection pool.
7. (mid) Logging, config, CLI (argparse/typer), cấu trúc project cho nhiều job migrate.
8. (lead) Review code Python của team (và code AI sinh): checklist, anti-pattern pandas (iterrows, apply, chained assignment), quy ước.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuyển sang vị trí **Senior Python Data** (migrate SQL Oracle sang Python 3.10 + Polars, python-oracledb, Hadoop trên cloud, dùng AI; nghiệp vụ chuỗi cung ứng). Code Python đặt trong khối ~~~text (validator chưa có lang python) hoặc ~~~bash cho lệnh; ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Python 3.10, pandas 2.x, NumPy 1.26/2.x, Polars 1.x (API hiện hành: group_by, with_columns, pl.col, LazyFrame.collect, scan_parquet; KHÔNG dùng groupby cũ), python-oracledb (thin mode mặc định), Oracle 19c. Không chắc thì viết mức nguyên lý.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), ví dụ code, bảng so sánh, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip:. 3000–5000 ký tự, follow 2–3. Tỉ lệ level ~25% mid / 55% senior / 20% lead.

## Nghiệm thu
`node --check js/data/q-python.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4432-auto-q-python-cicd.md` → OK. Xong: `Status: DONE`.

## Notes
- python-013..020 đã thêm (CI ruff/mypy/pytest, Docker multi-stage + secret, golden/reconciliation test, retry/idempotency/checkpoint, Polars streaming + Enum, ThreadPool + connection pool, CLI/logging/config, review checklist + code AI); validate OK.
