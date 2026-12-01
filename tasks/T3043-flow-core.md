# T3043 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track core

Status: DONE
Agent: kilo
Owns: `js/data/lessons-core.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-core.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-core.js`.
- Nghiệm thu: `node --check js/data/lessons-core.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes
Da them 1 so do ~~~flow vao moi bai (tong 8 bai, 8 so do):
- lesson-core-001: chu ky try-with-resources (dong, loi chinh, suppressed)
- lesson-core-002: quyet dinh wildcard theo PECS (extends/super/plain)
- lesson-core-003: tao snapshot an toan (copy khi nhan/tra ve, shallow vs deep)
- lesson-core-005: StringBuilder noi chuoi trong vong lap (buffer, gap doi, toString)
- lesson-core-006: THAY THE so do ASCII ~~~text (loi key mutable trong HashMap) bang ~~~flow
- lesson-core-007: retry chi loi transient va co tran (retryOn, lan cuoi, suppressed)
- lesson-core-009: chuong trinh Optional thay cho null-check lon (map, filter, orElse)
- lesson-core-010: hai duong tra cuu HashMap vs TreeMap (hashCode/bucket/equals, compareTo/cay)
Moi so do co title, dir: TB, <= 12 node, nhãn <= 40 ky tu, khong backtick/${. Da chay node --check, build-light-index, validate.js -> OK.
Reviewed-by: kilo (T3043R)
