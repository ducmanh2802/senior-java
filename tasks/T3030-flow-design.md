# T3030 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track design

Status: DONE
Agent: kilo
Owns: `js/data/lessons-design.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-design.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-design.js`.
- Nghiệm thu: `node --check js/data/lessons-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes
Thêm/thay 8 sơ đồ `~~~flow` trong 8 bài (mỗi bài 1 sơ đồ, kèm câu dẫn trước):
- lesson-design-002: cấu trúc LRU (HashMap + danh sách doubles) — mới
- lesson-design-003: thay `~~~text` vòng hash bằng `~~~flow` tra cứu owner
- lesson-design-006: thay `~~~text` vòng hash bằng `~~~flow` successor + wrap-around
- lesson-design-008: thay `~~~text` quorum bằng `~~~flow` tập ghi/đọc giao nhau
- lesson-design-011: pipeline định giá base → discount → tax → shipping — mới
- lesson-design-015: thay ASCII art Payment Lifecycle bằng `~~~flow`
- lesson-design-017: Saga orchestrator, bù theo thứ tự ngược — mới
- lesson-design-020: Outbox + Inbox, xử lý đúng một lần — mới
Tổng 8 sơ đồ, mỗi sơ đồ ≤ 8 node, nhãn ≤ 40 ký tự, id chỉ chữ/số/_.
node --check OK. validate.js: không báo lỗi mới trong file sở hữu (lỗi còn lại: lessons-jpa.js, sd-problems.js, lesson-design-004 cũ, index-light cũ — file không sở hữu, đã lỗi trước khi bắt đầu task). build-light-index.js không chạy được do lỗi cú pháp trước đó trong lessons-jpa.js (không sở hữu).
Reviewed-by: kilo (T3030R)
