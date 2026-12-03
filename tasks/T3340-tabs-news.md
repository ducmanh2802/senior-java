# T3340 — Thanh tab chung cho #/news (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/news.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/news.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `news`.
- Gia đình "Việc làm", tab theo thứ tự: `[['jobs','nav.jobs'],['news','nav.news']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/news.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `news` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
- Đã thêm `JOB_TABS = [['jobs','nav.jobs'],['news','nav.news']]` + bản sao nhỏ `viewTabsHtml(ariaKey, tabs, cur)` (mẫu theo `js/views/labs.js`), chèn `viewTabsHtml('nav.jobs', JOB_TABS, 'news')` ở đầu `root.innerHTML` trong `render()` (màn hình chính: digest + feed).
- `aria-label` dùng key `nav.jobs` (gần nghĩa nhất với tên nhóm "Việc làm"; i18n.js không có key tên nhóm riêng — không sửa i18n.js theo luật).
- Tab hiện tại = `news` → có `class="active" aria-current="page"`. Không đổi logic khác.
- Nghiệm thu: `node --check js/views/news.js` OK; script Node tạm với `scripts/browser-shim.js` render `[]` không throw, HTML có `class="view-tabs"` và tab `news` có `aria-current` (đã xoá script tạm).
- `node scripts/validate.js`: KHÔNG in OK vì có lỗi ~~~flow ở các file KHÁC không thuộc task này (`lessons-testing.js`, `lessons-devops.js`, `lessons-autotest.js` — đang do agent khác làm dở). news.js KHÔNG có lỗi nào trong báo cáo. Không sửa file ngoài quyền sở hữu (luật 3).
Reviewed-by: verify-only (code/UI task)
