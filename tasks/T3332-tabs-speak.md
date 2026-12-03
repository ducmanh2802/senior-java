# T3332 — Thanh tab chung cho #/speak (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/speak.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/speak.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `speak`.
- Gia đình "Phỏng vấn thử", tab theo thứ tự: `[['mock','nav.mock'],['interview','nav.interview'],['speak','nav.speak']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/speak.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `speak` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
- Đã thêm `SPEAK_TABS = [['mock','nav.mock'],['interview','nav.interview'],['speak','nav.speak']]` và bản sao nhỏ `viewTabsHtml(ariaKey, tabs, cur)` (giống labs.js/mock.js), chèn `viewTabsHtml('nav.interviewGroup', SPEAK_TABS, 'speak')` ở đầu `renderAll()` (trước `.page-head`). Tab hiện tại = `speak` có `aria-current="page"`.
- `aria-label` dùng key nhóm `nav.interviewGroup` ('Phỏng vấn' / 'Interview') — có sẵn trong i18n.js. Các key tab `nav.mock`, `nav.interview`, `nav.speak` đều có sẵn; không sửa i18n.js.
- Nghiệm thu: `node --check js/views/speak.js` OK; script Node tạm với browser-shim render `[]` không throw, HTML có `class="view-tabs"` và tab `speak` có `aria-current` (đã xoá script tạm).
- `node scripts/validate.js`: KHÔNG in "OK" vì repo đang có nhiều lỗi CÓ SẴN ở file của task khác (q-spring-data.js, labs-gc.js, bugs.js, lessons-spring/jpa/db/sql/testing/devops/autotest.js, projects.js, path.js, index-light.js cũ). Không có lỗi nào thuộc `js/views/speak.js`. Theo luật 3, không tự sửa file của task khác.
Reviewed-by: verify-only (code/UI task)
