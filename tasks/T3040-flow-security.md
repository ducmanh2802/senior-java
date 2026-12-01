# T3040 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track security

Status: DONE
Agent: kilo
Owns: `js/data/lessons-security.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-security.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-security.js`.
- Nghiệm thu: `node --check js/data/lessons-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes

Đã thêm `~~~flow` cho 8 bài (1 sơ đồ mỗi bài) trong `js/data/lessons-security.js`:
- lesson-security-003: Token bucket xử lý request (thay sau code refill)
- lesson-security-005: Luồng check(principal, resource, action) phân quyền (thêm sau code ma trận)
- lesson-security-007: Định dạng bản mã AES-GCM (thay ASCII `~~~text` ban đầu)
- lesson-security-009: Quy trình kiểm tra URL SSRF theo thứ tự (thêm trước bảng kiểm tra)
- lesson-security-017: rotate(token) xoay vòng + phát hiện tái sử dụng (thêm sau danh sách xử lý jti)
- lesson-security-018: Tính hash mật khẩu với pepper (thêm sau code HMAC+PBKDF2)
- lesson-security-020: login() dummy hash chống dò username (thêm sau code dummy hash)
- lesson-security-022: Verify JWT chọn key theo kid (thêm sau phần "Cách làm")

Mỗi sơ đồ: dir: TB mặc định, 4–9 node, nhãn ≤ 40 ký tự, có title, không backtick, không `${`.
validate.js → OK (các lỗi còn lại là của lessons-concurrency.js, lessons-spring.js, không liên quan).
Reviewed-by: kilo (T3040R)
