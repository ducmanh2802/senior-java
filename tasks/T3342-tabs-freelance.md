# T3342 — Thanh tab chung cho #/freelance (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/freelance.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/freelance.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `freelance`.
- Gia đình "Freelance", tab theo thứ tự: `[['upwork','nav.upwork'],['freelance','nav.freelance']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/freelance.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `freelance` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
- Đã thêm `FREELANCE_TABS = [['upwork','nav.upwork'],['freelance','nav.freelance']]` + `viewTabsHtml(ariaKey, tabs, cur)` (bản sao nhỏ theo mẫu labs.js/bugs.js) vào `js/views/freelance.js`, chèn `viewTabsHtml('nav.freelanceAll', FREELANCE_TABS, 'freelance')` ở đầu cả 2 nhánh render (data rỗng + render chính).
- `aria-label` dùng key nhóm `nav.freelanceAll` ('🚀 Freelance' / '🚀 Freelance') — có sẵn trong i18n.js. Các key `nav.upwork`, `nav.freelance` đều có sẵn; không sửa i18n.js.
- Nghiệm thu: `node --check js/views/freelance.js` OK; script tạm với browser-shim render `[]` → HTML có `class="view-tabs"`, tab `freelance` có `aria-current="page"`, tab `upwork` có mặt; đã xoá script tạm.
- `node scripts/validate.js`: file của task (freelance.js) không có lỗi. Validate vẫn báo LỖI ở các file KHÁC không thuộc task này (lessons-testing.js, lessons-devops.js, lessons-autotest.js — lỗi cú pháp `~~~flow`). Theo luật 3, không tự sửa file ngoài quyền sở hữu; đề xuất integrator/task nội dung liên quan kiểm lại các sơ đồ flow đó.
Reviewed-by: verify-only (code/UI task)
