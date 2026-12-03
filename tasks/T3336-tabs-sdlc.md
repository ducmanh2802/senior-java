# T3336 — Thanh tab chung cho #/sdlc (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/sdlc.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/sdlc.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `sdlc`.
- Gia đình "Dự án", tab theo thứ tự: `[['projects','nav.projects'],['sdlc','nav.sdlc']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/sdlc.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `sdlc` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
File `js/views/sdlc.js` đã có sẵn implementation thanh tab (hằng `SDLC_TABS` và hàm `viewTabsHtml` ở dòng 66-71, được gọi trong `renderList` dòng 96 và `renderScenario` dòng 146). Kiểm tra: `node --check` pass, render view qua browser-shim thành công có `.view-tabs` và `aria-current="page"` cho tab `sdlc`. Các key i18n `nav.projects`, `nav.sdlc`, `nav.project` đều có sẵn trong `js/core/i18n.js`. Không cần sửa thêm file nào.
Reviewed-by: verify-only (code/UI task)
