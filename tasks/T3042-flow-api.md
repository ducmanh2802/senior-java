# T3042 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track api

Status: DONE
Agent: kilo
Owns: `js/data/lessons-api.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-api.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-api.js`.
- Nghiệm thu: `node --check js/data/lessons-api.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes

Da them/thay 7 so do ~~~flow trong 6 bai hoc (chi sua body, khong sua bai tap/test):
- lesson-api-001: thay ~~~text cau truc HTTP message bang 1 flow (4 node)
- lesson-api-002: them 1 flow quyet dinh tra status code (10 node)
- lesson-api-003: them 1 flow idempotency key xu ly song song (11 node)
- lesson-api-005: them 1 flow cursor pagination lay ban ghi sau moc (8 node)
- lesson-api-009: them 2 flow (GET If-None-Match 4 node; PUT/PATCH If-Match 6 node)
- lesson-api-010: thay ~~~text chuoi gui request bang 1 flow lien trinh cac tang (5 node, dir LR)

Da chay: node --check (OK), node scripts/build-light-index.js (OK), node scripts/validate.js (khong co loi trong lessons-api.js; cac con loi con lai o lessons-concurrency.js/lessons-spring.js khong thuoc nhiem vu nay).
Reviewed-by: kilo (T3042R)
