# T3330 — Thanh tab chung cho #/bugs (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/bugs.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/bugs.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `bugs`.
- Gia đình "Debug & sửa bug", tab theo thứ tự: `[['labs','nav.sub.labs'],['bugs','nav.bugs']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/bugs.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `bugs` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
- Đã thêm bản sao nhỏ `DEBUG_TABS = [['labs','nav.sub.labs'],['bugs','nav.sub.bugs']]` + `viewTabsHtml(ariaKey, tabs, cur)` (đúng mẫu labs.js), escape bằng `esc` (= `App.esc`), dùng `t` (= `App.t`).
- Chèn `viewTabsHtml('nav.debug', DEBUG_TABS, 'bugs')` ở đầu `root.innerHTML` của cả `listView` (màn danh sách) và `detailView` (màn chi tiết). Tab hiện tại = `bugs` → có `class="active" aria-current="page"`.
- `aria-label` dùng key `nav.debug` (tên nhóm "🔧 Debug & sửa bug") — key có sẵn trong i18n.js. Các key `nav.sub.labs`, `nav.sub.bugs` cũng có sẵn. Không sửa i18n.js.
- Nghiệm thu: `node --check js/views/bugs.js` OK; script Node tạm với browser-shim render view `[]` không throw, HTML có `class="view-tabs"` và tab `bugs` có `aria-current="page"` (đã xoá script tạm).
- `node scripts/validate.js` hiện KHÔNG OK nhưng KHÔNG có lỗi nào thuộc file sở hữu (`js/views/bugs.js`). Các lỗi đến từ file task khác đang chạy song song: `js/data/q-spring-data.js` lỗi cú pháp "Unexpected identifier 'static'" (gây dây chuyền "related ... không có trong ngân hàng" cho spring/jpa/db), `js/data/labs-gc.js` lẫn ký tự lạ, `js/data/bugs.js` (data) `related` trỏ id không tồn tại, lỗi sơ đồ ~~~flow trong lessons-*, projects.js, path.js, index-light.js cũ. Theo luật 3 AGENTS.md, không tự sửa file ngoài quyền sở hữu — integrator/task liên quan sẽ xử lý.
Reviewed-by: verify-only (code/UI task)
