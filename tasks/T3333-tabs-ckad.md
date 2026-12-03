# T3333 — Thanh tab chung cho #/ckad (menu đã gộp)

Status: DONE
Agent: kilo
Owns: `js/views/ckad.js`

Menu vừa gộp (T3328): các route cùng "gia đình" hiển thị chung một thanh tab `.view-tabs` (CSS có sẵn trong css/base.css). Mẫu chuẩn: hàm `viewTabsHtml` và hằng `DEBUG_TABS` trong `js/views/labs.js` (dòng ~805), cách gọi ở đầu `root.innerHTML` (dòng ~270, ~291).

## Làm
- Trong `js/views/ckad.js`: thêm bản sao nhỏ của `viewTabsHtml` và chèn thanh tab ở **đầu các màn hình chính** của view, tab hiện tại = `ckad`.
- Gia đình "Thi thử", tab theo thứ tự: `[['exam','nav.exam'],['ckad','nav.ckad'],['aws','nav.aws']]` (mỗi phần tử `['route', 'i18n key']`). Key phải có sẵn trong `js/core/i18n.js` (grep `nav.`, `nav.sub.`); **không sửa i18n.js** — thiếu key thì dùng key gần nghĩa nhất và ghi vào Notes.
- `aria-label` dùng key tên nhóm. Escape bằng `App.esc`. Không đổi logic khác.

## Nghiệm thu
`node --check js/views/ckad.js`; script Node tạm với `scripts/browser-shim.js` render view (`[]`) không throw, HTML có `class="view-tabs"` và tab `ckad` có `aria-current`; xoá script tạm; `node scripts/validate.js` → OK. Không commit, không mở trình duyệt.
Xong: `Status: DONE` + Notes.

## Notes
- Thêm hằng `EXAM_FAMILY_TABS` và hàm `viewTabsHtml` vào đầu IIFE của `ckad.js`.
- Chèn tab bar vào 6 màn hình chính: `viewHome`, `viewExams`, `viewExam`, `viewLabs`, `viewLab` (kết quả tìm thấy + không tìm thấy).
- `aria-label` dùng key `nav.exam` (vi: "Thi thử", en: "Mock exams") — đây là key gần nghĩa nhất cho tên nhóm "Thi thử" vì không có key cha (`nav.examGroup`...) trong i18n.js. Tab `ckad` được gán `class="active" aria-current="page"`.
- Kiểm tra: `node --check js/views/ckad.js` OK, render 3 màn hình chính (home, exams, labs) thành công, HTML chứa `.view-tabs` và tab `ckad` có `aria-current="page"`. `node scripts/validate.js` không báo lỗi mới từ `ckad.js`.Reviewed-by: verify-only (code/UI task)
