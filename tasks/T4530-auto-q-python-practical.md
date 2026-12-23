# T4530 — 10 câu Python thực chiến cho data pipeline (cơ bản → trung cấp): python-021..030

Status: DONE
Agent: kilo
Owns: `js/data/q-python.js`

## Bối cảnh
Đã có python-001..020: kiểu dữ liệu, generator, decorator, GIL, typing, pandas, NumPy, Polars, python-oracledb, tối ưu, đóng gói. Xem danh sách bằng `node scripts/qtool.js list js/data/q-python.js` (hoặc grep `id:`) và KHÔNG viết trùng ý.

## Việc cần làm
Thêm python-021 → python-030 (topic `python`). Câu hỏi theo phong cách phỏng vấn thật ("Bạn xử lý … thế nào?", "So sánh … khi nào chọn cái nào?"):
1. (mid) Đọc file export từ Oracle: encoding (UTF-8 vs cp1252/latin-1), BOM, dấu tiếng Việt, xuống dòng nằm trong dữ liệu; đọc CSV vài GB an toàn (csv module, đọc theo chunk, Polars scan_csv).
2. (mid) datetime và múi giờ: naive vs aware, zoneinfo (có từ 3.9), DATE/TIMESTAMP của Oracle khi về Python, bẫy DST; so sánh với java.time.
3. (mid) Decimal vs float cho tiền và số lượng tồn kho: sai số float, quantize, ROUND_HALF_UP vs ROUND_HALF_EVEN; lấy NUMBER từ Oracle dạng Decimal (kiểm tra tài liệu python-oracledb trước khi nêu tên thuộc tính cấu hình).
4. (mid) Exception cho dev Java: EAFP vs LBYL, try/except/else/finally, raise … from (exception chaining), custom exception; vì sao Python không có checked exception.
5. (senior) Hàm nâng cao: *args/**kwargs, keyword-only, closure, functools (partial, lru_cache, wraps, reduce); dựng pipeline biến đổi bản ghi từ các hàm nhỏ.
6. (senior) OOP Python cho dev Java: class vs dataclass vs NamedTuple vs TypedDict, @property, __eq__/__hash__/__repr__, ABC vs Protocol (duck typing); mô hình hoá PurchaseOrder / StockMovement.
7. (senior) itertools và generator pipeline: islice, groupby (bẫy: phải sort trước), chain, tee; tự viết hàm batched cho Python 3.10 (itertools.batched chỉ có từ 3.12); xử lý file 50 GB theo lô.
8. (senior) Cấu hình và bí mật: biến môi trường, file .env, pydantic-settings (mức nguyên lý), không hard-code mật khẩu Oracle; logging có cấu trúc (JSON) bằng logging.config; so với Spring profile.
9. (mid) Quản lý dependency: venv, pip, requirements.txt vs pyproject.toml, khoá phiên bản (pip-tools/poetry/uv), wheel, cài trên server không có internet.
10. (senior) Test code xử lý dữ liệu: pytest (fixture, parametrize, tmp_path, monkeypatch), giả lập DB, so sánh DataFrame (polars.testing.assert_frame_equal, pandas.testing.assert_frame_equal), dữ liệu biên (rỗng, NULL, trùng khoá).

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns và chỉ THÊM. Không commit. Dùng công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuẩn bị phỏng vấn vị trí **Senior Python Data**: migrate SQL Oracle sang Python 3.10 + Polars/pandas/NumPy, python-oracledb, Hadoop trên cloud, CI/CD cơ bản, dùng AI; nghiệp vụ chuỗi cung ứng (nhập xuất kho, đơn hàng, tồn kho, mua hàng). Lấy ví dụ từ nghiệp vụ này.
- Code Python đặt trong khối ~~~text (validator chưa có lang python), lệnh trong ~~~bash; ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Python 3.10 (ghi rõ khi tính năng chỉ có từ 3.11/3.12), pandas 2.x, NumPy 1.26/2.x, Polars 1.x (group_by, with_columns, pl.col; KHÔNG dùng groupby cũ), python-oracledb (thin mode mặc định), Oracle 19c. Không chắc thì viết ở mức nguyên lý, không bịa API, flag hay giá trị mặc định.
- Mỗi đáp án gồm: **Tóm tắt:** (1–2 câu); các mục ### đi sâu (cơ chế, VÌ SAO); ví dụ code; bảng so sánh khi hợp; ### Ví dụ đời thực có số liệu; ### Trả lời mẫu khi phỏng vấn (150–220 từ); kết bằng > Senior tip:. Dài 3000–5000 ký tự; follow 2–3 câu.
- Viết tiếng Việt CÓ DẤU đầy đủ. Không có ký tự backtick, không có `${` trong template literal.

## Nghiệm thu
`node --check js/data/q-python.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4530-auto-q-python-practical.md` → `check-owned: OK`. Xong: `Status: DONE`, Notes ghi các id đã thêm kèm level.

## Notes

Đã thêm 10 câu python-021 → python-030 vào js/data/q-python.js (chỉ THÊM, không sửa câu cũ):
- python-021 (mid): đọc file CSV xuất Oracle, encoding UTF-8/cp1252/latin-1, BOM, xuống dòng trong dữ liệu, csv module, Polars scan_csv
- python-022 (mid): datetime naive vs aware, zoneinfo (3.9+), Oracle DATE/TIMESTAMP, bẫy DST, so sánh java.time
- python-023 (mid): Decimal vs float tiền/tồn kho, quantize, ROUND_HALF_UP vs ROUND_HALF_EVEN, oracledb.fetch_decimals
- python-024 (mid): exception cho dev Java, EAFP vs LBYL, try/except/else/finally, raise … from, custom exception, không checked exception
- python-025 (senior): *args/**kwargs, keyword-only, closure, functools (partial, lru_cache, wraps, reduce), pipeline biến đổi bản ghi
- python-026 (senior): OOP Python cho dev Java, class/dataclass/NamedTuple/TypedDict, @property, __eq__/__hash__/__repr__, ABC vs Protocol, PurchaseOrder/StockMovement
- python-027 (senior): itertools islice/groupby/chain/tee, tự viết batched cho Python 3.10, xử lý file 50 GB theo lô
- python-028 (senior): cấu hình và bí mật, env/.env, pydantic-settings, không hard-code mật khẩu, logging JSON logging.config, so với Spring profile
- python-029 (mid): quản lý dependency, venv/pip, requirements.txt vs pyproject.toml, lock file (pip-tools/poetry/uv), wheel, cài server không internet
- python-030 (senior): test dữ liệu, pytest fixture/parametrize/tmp_path/monkeypatch, giả lập DB, assert_frame_equal, dữ liệu biên

Tất cả đáp án đủ **Tóm tắt:**, các mục ###, ví dụ code ≤ 30 dòng, **Ví dụ đời thực** có số liệu, **Trả lời mẫu** 150–220 từ, kết > Senior tip:, follow 2–3 câu. Không backtick, không `${`, tiếng Việt có dấu đầy đủ.
node --check: OK; node scripts/build-light-index.js: OK; node scripts/validate.js: OK (không lỗi naming q-python.js); node scripts/check-owned.js: OK.
Reviewed-by: kilo (T4530R)
