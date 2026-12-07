# T3331 — Thanh tab chung cho #/interview (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/interview.js`
After: T3329

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/interview.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `interview`.
- Gia đình "Phỏng vấn thử", tab theo thứ tự: `[['mock','nav.mock'],['interview','nav.interview'],['speak','nav.speak']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/interview.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `interview` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
- Thêm `INTERVIEW_TABS = [['mock','nav.mock'],['interview','nav.interview'],['speak','nav.speak']]` và bản sao nhỏ của `viewTabsHtml` vào `js/views/interview.js`.
- Chèn `viewTabsHtml('nav.interviewGroup', INTERVIEW_TABS, 'interview')` ở đầu 3 màn hình chính: `setup()`, `session()`, `result()`.
- Tất cả key i18n đã có sẵn (nav.mock, nav.interview, nav.speak, nav.interviewGroup), không sửa i18n.js.
- Đã chạy: `node --check js/views/interview.js` (OK), script tạm render view (`[]`) không throw, có `class="view-tabs"` và tab `interview` có `aria-current`, rồi xoá script tạm; `node scripts/validate.js` → OK. Không commit.
- Integrator 07/12: làm lại. Lần trước verify fail (smoke prefetch chập chờn) và thay đổi trong file view đã mất; HEAD chưa có thanh tab.
Reviewed-by: verify-only (code/UI task)
