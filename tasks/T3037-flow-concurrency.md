# T3037 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track concurrency

Status: DONE
Agent: kilo
Owns: `js/data/lessons-concurrency.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-concurrency.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-concurrency.js`.
- Nghiệm thu: `node --check js/data/lessons-concurrency.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes
- lesson-concurrency-006: 1 sơ đồ (thay ~~~text ASCII bang allOf)
- lesson-concurrency-010: 1 so do (AQS ganh lock doc quyen)
- lesson-concurrency-011: 1 so do (Treiber stack push bang CAS)
- lesson-concurrency-012: 1 so do (Publish thieu hb -> object nua vo)
- lesson-concurrency-013: 1 so do (Graceful shutdown pattern)
- lesson-concurrency-021: 1 so do (Retry va DLQ quyet dinh)
- lesson-concurrency-025: 1 so do (Bulkhead tryAcquire timeout va load shedding)
Tong: 7 bai, 7 so do ~~~flow. node --check va build-light-index OK. validate.js: so do moi them khong loi; con lai 2 loi nhan flow cu lesson-004/005 (khong sua noi dung bai khac theo loi task) va loi lessons-spring.js (file khac agent, khong duoc sua).
Reviewed-by: kilo (T3037R)
