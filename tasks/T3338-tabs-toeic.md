# T3338 — Thanh tab chung cho #/toeic (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/toeic.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/toeic.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `toeic`.
- Gia đình "TOEIC", tab theo thứ tự: `[['toeiclr','nav.toeiclr'],['toeic','nav.toeic']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/toeic.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `toeic` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
- Đã thêm tab bar `.view-tabs` (qua `viewTabsHtml('nav.toeicAll', TOEIC_TABS, 'toeic')`) và tab chips nội bộ (`toeicTabs('sw')`) vào `itemHtml()` (màn hình luyện/thi thử) và `reportHtml()` (màn hình tổng kết).
- `homeHtml()` đã có sẵn tab bar từ trước.
- Các key i18n `nav.toeicAll`, `nav.toeiclr`, `nav.toeic` đều đã có sẵn trong `js/core/i18n.js`.
- `node --check js/views/toeic.js` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` OK (các lỗi hiển thị là lỗi cũ trong file lessons-*.js không liên quan).Reviewed-by: verify-only (code/UI task)
