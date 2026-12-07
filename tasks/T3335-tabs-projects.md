# T3335 — Thanh tab chung cho #/projects (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/projects.js`
After: T3329

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/projects.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `projects`.
- Gia đình "Dự án", tab theo thứ tự: `[['projects','nav.projects'],['sdlc','nav.sdlc']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/projects.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `projects` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
Đã thêm `PROJECTS_TABS` + `viewTabsHtml` (aria key `nav.project`) vào `js/views/projects.js`, chèn tab ở đầu `list()`, `detail()`, và nhánh notFound. `node --check` pass, `node scripts/validate.js` → OK.
- Integrator 07/12: làm lại. Lần trước verify fail (smoke prefetch chập chờn) và thay đổi trong file view đã mất; HEAD chưa có thanh tab.
Kilo verify (07/12): `node --check js/views/projects.js` pass; smoke render (`[]`) qua `scripts/browser-shim.js` không throw, HTML có `class="view-tabs"` và tab `projects` có `aria-current="page"`; `node scripts/validate.js` → OK. Không commit.
Reviewed-by: verify-only (code/UI task)
