# T3341 — Thanh tab chung cho #/upwork (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/upwork.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/upwork.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `upwork`.
- Gia đình "Freelance", tab theo thứ tự: `[['upwork','nav.upwork'],['freelance','nav.freelance']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/upwork.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `upwork` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
- Đã thêm `FREELANCE_TABS = [['upwork','nav.upwork'],['freelance','nav.freelance']]` + bản sao nhỏ `viewTabsHtml(ariaKey, tabs, cur)` (theo mẫu labs.js/bugs.js) vào đầu `js/views/upwork.js`.
- Chèn `viewTabsHtml('nav.freelanceAll', FREELANCE_TABS, 'upwork')` ở đầu `rootEl.innerHTML` trong `render()` (mọi màn hình chính: cẩm nang, case, chi tiết), tab hiện tại = `upwork`.
- `aria-label` dùng key `nav.freelanceAll` ('🚀 Freelance') — key tên nhóm gần nghĩa nhất có sẵn trong i18n.js (không sửa i18n.js). Các key `nav.upwork`, `nav.freelance` đều có sẵn.
- Escape bằng `esc` (App.esc). Không đổi logic khác.
- Nghiệm thu: `node --check js/views/upwork.js` OK; script Node tạm với browser-shim render `[]` không throw, HTML có `class="view-tabs"` và tab `upwork` có `aria-current="page"` (đã xoá script tạm).
- `node scripts/validate.js`: các lỗi còn lại đều nằm ở `js/data/lessons-testing.js`, `lessons-devops.js`, `lessons-autotest.js` (sơ đồ ~~~flow) — KHÔNG thuộc T3341, do task khác đang làm dở; không sửa (luật 3). `upwork.js` không có lỗi.
Reviewed-by: verify-only (code/UI task)
