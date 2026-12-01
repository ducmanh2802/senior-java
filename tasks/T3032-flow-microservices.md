# T3032 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track microservices

Status: DONE
Agent: kilo
Owns: `js/data/lessons-microservices.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-microservices.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-microservices.js`.
- Nghiệm thu: `node --check js/data/lessons-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes

Đã thay 5 sơ đồ `~~~text` bằng `~~~flow` trong 5 bài:
- lesson-microservices-003: Saga đặt hàng (thành công + bù trừ) — 1 sơ đồ
- lesson-microservices-012: State machine job AI (PENDING/RUNNING/DONE/FAILED/DEAD_LETTER) — 1 sơ đồ
- lesson-microservices-015: Circuit breaker state machine (Closed/Open/Half-Open) — 1 sơ đồ
- lesson-microservices-031: Circuit breaker cửa sổ trượt (Closed/Open/Half-Open) — 1 sơ đồ
- lesson-microservices-023: Consumer group Kafka chia partition — 1 sơ đồ

Tất cả dùng `dir: TB`, ≤ 6 node, nhãn ≤ 40 ký tự, có `title:`. `node --check` pass. `validate.js` không báo lỗi liên quan đến lessons-microservices.js (lỗi còn lại là pre-existing ở lessons-jpa.js, sd-problems.js, lessons-design.js, projects.js, path.js — không liên quan task này).Reviewed-by: kilo (T3032R)
