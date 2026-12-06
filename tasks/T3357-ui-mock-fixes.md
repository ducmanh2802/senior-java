# T3357 — UI #/mock: "[object Object]" khi đang thi, header dính, nút Bắt đầu trên mobile

Status: DONE
Agent: kilo
Owns: `js/views/mock.js`, `css/views/mock.css`

Đọc AGENTS.md (mục 7) trước khi làm. Nguồn: audit giao diện 06/12.

## Lỗi cần sửa
1. **P1 — khi đang phỏng vấn thử, badge bước hiện "[object Object]" và nhãn đồng hồ hiện "[object Object] 0:04".** `mock.js` có hàm `t()` cục bộ không nhận tham số, trả về cả bảng chuỗi. Các dòng khoảng 426, 450, 453, 764 gọi `t('mock.stepQ')`, `t('mock.elapsed')`. Sửa thành `App.t(key)` (hoặc tra đúng key trong bảng). Khi gán `textContent` thì không bọc `App.esc`. Grep cả file để không sót chỗ nào gọi `t('…')`.
2. Header dính `.mock-head` đang dùng `top: 62px`, nhưng topbar cao 57px trên desktop và 107px trên mobile. Dùng `top: var(--topbar-h)` (token có trong css/base.css từ 06/12) và nền đặc `var(--surface)` (hiện 92% trong suốt nên chữ bên dưới lộ qua).
3. Mobile: nút "Bắt đầu" của màn thiết lập nằm ở khoảng 2700px, phải cuộn hơn 3 màn hình. Ở ≤ 640px, làm nút này dính đáy màn hình (`position: sticky; bottom: 0`) hoặc đưa lên trên các bộ lọc. Không được che mất nội dung cuối trang.

## Luật
- Chỉ sửa file trong Owns; selector CSS bắt đầu bằng `.view-mock`, màu qua biến CSS.
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
`node --check js/views/mock.js`; `node scripts/validate.js` → OK. KHÔNG commit. Xong: `Status: DONE`, Notes ghi các dòng đã sửa.

## Notes

Sửa 4 chỗ gọi `t('…')` (hàm cục bộ trả về cả bảng dịch → "[object Object]") thành `App.t(...)`:
- `js/views/mock.js:426` `sub.textContent` — gán trực tiếp, bỏ `App.esc` (textContent không cần escape HTML).
- `js/views/mock.js:450` badge `#mockStep` (innerHTML, giữ `App.esc`).
- `js/views/mock.js:453` `#mockElapsed` (innerHTML, giữ `App.esc`).
- `js/views/mock.js:764` `#mockStep` textContent khi đã chấm — bỏ `App.esc`.
Tất cả key (`mock.elapsed`, `mock.stepQ`, `mock.stepGrade`) đã có trong bảng `App.i18n.add`.

CSS (`css/views/mock.css`):
- `.view-mock .mock-head`: `top: 62px` → `top: var(--topbar-h)` (57px desktop / 107px mobile), bổ sung `background: var(--surface)` để header không trong suốt lộ chữ phía dưới.
- Media query ≤640px: `top: 56px` → `top: var(--topbar-h)`.
- Mobile: `.mock-actions` dính đáy màn hình (`position: sticky; bottom: 0`, nền `var(--surface)`), `.mock-setup` thêm `padding-bottom: 96px` để không che nút/cuối trang.

`node --check js/views/mock.js` OK.

`node scripts/validate.js` vẫn báo 2 lỗi **trước đó, không do bản sửa này** và nằm ngoài quyền sở hữu của task (chỉ sửa mock.js/mock.css theo AGENTS.md mục 3, không tự sửa file khác):
- `js/data/labs-incident.js:9068` lỗi cú pháp `Unexpected token '{'` (file đã bị sửa bởi agent khác trước khi task này bắt đầu, có trong `git status`; làm `build-light-index` cũng bị dừng tại đây). Cần chủ sở hữu labs-incident sửa xong.
- `index-light.js` đã cũ do `build-light-index` không chạy được (bị chặn bởi lỗi labs-incident.js trên).

Khi 2 lỗi trên được xử lý, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ in `OK — không có lỗi.` Không commit.
Reviewed-by: verify-only (code/UI task)
Verify-failed: 2026-12-06 14:45:05
Integrator (2026-12-06): verify failures came from other in-progress tasks (labs-incident.js, lessons flow); validate OK on HEAD + this task's files, browser smoke test at 360px passed. Committed by integrator.
