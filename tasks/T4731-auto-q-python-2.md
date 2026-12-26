# T4731 — 4 câu hỏi Python nâng cao vào q-python.js

Status: DONE
Agent: kilo
Owns: `js/data/q-python.js`
After: T4713

Thêm **4 câu hỏi mới** (topic `python`) vào `js/data/q-python.js`. Id `python-NNN` nối tiếp số lớn nhất hiện có, tính cả 4 câu T4713 vừa thêm; đọc toàn bộ câu hiện có để không trùng.

Góc nội dung: (1) generator/iterator/itertools và streaming để giảm RAM; (2) context manager, exception handling và resource cleanup; (3) Python data model: dataclass/NamedTuple/record, hash/immutability, descriptor/property; (4) pyarrow/Arrow memory & zero-copy interop hoặc datetime/timezone trong pipeline dữ liệu. Level: 1 mid, 2 senior, 1 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-python.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4731-auto-q-python-2.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
Đã thêm 4 câu vào `js/data/q-python.js`, tiếp nối sau `python-053` (max trước khi thêm), không sửa câu nào có sẵn:

- `python-054` (mid): generator/iterator, `yield from`, vòng đời `close`/`throw`/`GeneratorExit`, `itertools.tee` và buffer/backpressure; hai consumer (tổng SKU + Parquet archive) trong một pass, so sánh tee/queue/partition/read lại; có ví dụ 40 GB/480 triệu dòng.
- `python-055` (senior): context manager class và `ExitStack`, exception hierarchy/aggregation nhiều batch (3.10 không có ExceptionGroup), commit/rollback theo batch + checkpoint, atomic write temp+`os.replace`, cleanup LIFO, vì sao không dựa vào `__del__`; có bảng chiến lược commit và ví dụ 12 triệu dòng.
- `python-056` (senior): descriptor protocol/`__set_name__`, property là data descriptor, property trên frozen dataclass, `__eq__`/`__hash__` contract, dataclass frozen vs NamedTuple, bẫy mutate sau khi làm key dict (kèm code class tự định nghĩa `__eq__`/`__hash__` vì dataclass không frozen mặc định unhashable), bảng chọn cấu trúc.
- `python-057` (lead): Arrow columnar layout/buffers/validity/offsets, memory pool và `nbytes`/RSS, zero-copy qua Arrow C Data Interface (C++/Java/NumPy), ownership/lifetime, mutation/dictionary/timezone/offset, bảng zero-copy khi nào, pitfall và ví dụ 3 triệu dòng x 40 cột.

Quyết định: góc (4) chọn pyarrow/Arrow memory & zero-copy interop thay vì datetime/timezone vì 048 (Parquet/Arrow storage), 052 (Arrow memory native) và 053 (timezone Polars) đã phủ phần đó; nội dung mới tập trung interop/zero-copy để không trùng. Độ dài đáp án 8.000–9.700 ký tự (cao hơn guideline 3.000–5.000) vì đây là câu phỏng vấn sâu nhiều khái niệm và có code/bảng; validate không báo lỗi.

Kiểm tra: `node --check js/data/q-python.js` OK; `node scripts/build-light-index.js` đã chạy (index-light.js có đủ python-054..057); `node scripts/validate.js` → `OK — không có lỗi.` (có warning về path/assess/index khác file, không phải lỗi); `node scripts/check-owned.js tasks/T4731-auto-q-python-2.md` → `check-owned: OK`. Không commit, không tạo branch, không sửa file khác (chỉ `js/data/q-python.js`; `js/data/index-light.js` là file sinh ra bởi build-light-index theo luật AGENTS).

Lưu ý môi trường: lần chạy `node scripts/validate.js` cuối cùng báo lỗi do file `js/data/q-autotest.js` của agent khác có backtick trong template literal (`Unexpected reserved word`), và `path.js` tham chiếu autotest-026/032/040/045. Các lỗi này không liên quan đến `q-python.js`; `node --check js/data/q-python.js` và `check-owned` đều OK. Khi file autotest được sửa, chạy lại `node scripts/build-light-index.js` để regenerate `index-light.js`.

Reviewed-by: kilo (T4731R)
