# T3337 — Thanh tab chung cho #/toeiclr (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/toeiclr.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/toeiclr.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `toeiclr`.
- Gia đình "TOEIC", tab theo thứ tự: `[['toeiclr','nav.toeiclr'],['toeic','nav.toeic']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/toeiclr.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `toeiclr` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
Đã thêm `viewTabsHtml('nav.toeicAll', TOEIC_FAMILY_TABS, 'toeiclr')` vào 6 màn hình chính:
1. `viewTests()` - danh sách đề (route mặc định)
2. `viewTest(t)` - chọn part của một đề
3. `runSession()` empty list - khi không có unit
4. `runSession.draw()` - luyện part/thi thử
5. `runSession.result()` - màn hình kết quả
6. `renderTips()` - tips 4 kỹ năng

Các i18n key `nav.toeiclr`, `nav.toeic`, `nav.toeicAll` đều đã có sẵn trong `js/core/i18n.js`. Không sửa file nào khác. `node --check` pass, `node scripts/validate.js` không báo lỗi mới liên quan đến toeiclr.js.Reviewed-by: verify-only (code/UI task)
