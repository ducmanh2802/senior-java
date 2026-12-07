# T3039 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track sql

Status: DONE
Agent: kilo
Owns: `js/data/lessons-sql.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-sql.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-sql.js`.
- Nghiệm thu: `node --check js/data/lessons-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes
Thêm 1 sơ đồ `~~~flow` vào mỗi bài (7 bài, 7 sơ đồ):
- lesson-sql-003: Cách DB tính window function (WindowAgg), 8 node.
- lesson-sql-005: Hash join: build rồi probe, 6 node.
- lesson-sql-007: Quy trình chọn index scan hay seq scan, 6 node.
- lesson-sql-014: Báo cáo giao dịch: số dư lũy kế và phát hiện bất thường, 9 node.
- lesson-sql-016: Optimistic locking: vòng lặp CAS, 8 node.
- lesson-sql-018: Planner chọn kế hoạch qua chi phí và thống kê, 8 node.
- lesson-sql-021: Covering index cho phép index-only scan, 6 node.
Kiểm tra: `node --check js/data/lessons-sql.js` → OK; `node scripts/build-light-index.js` → OK; `node scripts/validate.js` → 0 lỗi liên quan đến lessons-sql.js (lỗi còn lại là do các file sở hữu bởi integrator: lessons-api.js, lessons-spring.js, lessons-security.js, path.js, related-index.js, index-light.js stale — không được sửa theo quy sở hữu).Reviewed-by: kilo (T3039R)
