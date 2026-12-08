# T3339 — Thanh tab chung cho #/jobs (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/jobs.js`
After: T3329

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/jobs.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `jobs`.
- Gia đình "Việc làm", tab theo thứ tự: `[['jobs','nav.jobs'],['news','nav.news']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/jobs.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `jobs` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
Đã thêm `viewTabsHtml('nav.jobs', JOBS_TABS, 'jobs')` vào `renderPrep` (dòng ~947) để thanh tab `.view-tabs` hiển thị trên màn hình ôn việc (`#/jobs/prep/:id`). Hai màn hình còn lại (`renderToday`, `renderMine`) đã có sẵn. Keys `nav.jobs` và `nav.news` đều có sẵn trong `i18n.js`.
Reviewed-by: verify-only (code/UI task)
