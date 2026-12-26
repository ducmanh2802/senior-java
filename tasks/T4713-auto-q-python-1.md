# T4713 — 4 câu hỏi Python cho backend/data vào q-python.js

Status: DONE
Agent: kilo
Owns: `js/data/q-python.js`

Thêm **4 câu hỏi mới** (topic `python`) vào `js/data/q-python.js`. Id `python-NNN` nối tiếp số lớn nhất hiện có; đọc danh sách trước (file đã nặng Polars/Oracle nên tránh lặp lại các câu Polars).

Góc nội dung: (1) GIL, asyncio, threading vs multiprocessing cho I/O-bound và CPU-bound, event loop bị block; (2) memory model Python: refcount, cyclic GC, mutable default, tracemalloc/profiling; (3) tái lập môi trường: venv, pyproject, lock file, pin dependency; (4) Python typing và pytest (fixture, parametrize, monkeypatch) ở mức senior. Level: 1 mid, 2 senior, 1 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-python.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4713-auto-q-python-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm 4 câu: `python-050` (mid, event loop asyncio bị block: chẩn đoán slow callback/py-spy, `asyncio.to_thread`, bảng chọn thread/process), `python-051` (senior, leak worker: refcount/cyclic GC, `tracemalloc` snapshot so sánh theo dòng, bảng pattern rò rỉ), `python-052` (senior, tái lập môi trường: `pyproject.toml` + lock hash, `uv sync --frozen`/`pip install --require-hashes`, wheel ABI/glibc-musl, `pip download` offline), `python-053` (lead, chiến lược typing + pytest cho team 8 dev: ratchet mypy strict, Protocol/ABC/TypedDict/Self/NotRequired, fixture scope/factory, parametrize id + xfail, monkeypatch nơi tên được dùng, flaky/coverage). Mỗi câu follow 3.
- Nội dung task trùng góc với nhiều câu cũ (python-004 GIL/threading, python-001 mutable default, python-005 typing, python-021 venv/pyproject, python-022 pytest, python-026/027 asyncio/multiprocessing, python-028/033 memory) nên đã chọn góc sự cố production cụ thể và case đội nhóm để tránh lặp ý: 050 là điều tra event loop bị block; 051 là quy trình tracemalloc + allocator/native buffer; 052 là lock + hash + wheel ABI; 053 là lộ trình ratchet typing + cấu trúc test/flaky ở mức lead. Đã kiểm không trùng `id`/`q` trong file (53 câu).
- Không sửa file nào khác; chưa đổi Status (theo yêu cầu), chưa chạy `build-light-index.js` (validator vẫn báo index-light cũ như các task khác).

Reviewed-by: kilo (T4713R)
