# T3380 — #/ckad và #/toeiclr: tiêu đề trang là h1, thẻ số liệu CKAD 2 cột trên điện thoại

Status: DONE
Agent: kilo
Owns: `js/views/ckad.js`, `css/views/ckad.css`, `js/views/toeiclr.js`, `css/views/toeiclr.css`

Đọc AGENTS.md (mục 2, 7) trước khi làm.

## Bối cảnh (integrator QA 07/12, 360×800)
- Tiêu đề trang dùng `<h2>` trong `.page-head`, nên hai trang không có `<h1>`; mọi view khác đều có. Ảnh hưởng screen reader và tiêu đề khi chia sẻ.
  - `js/views/ckad.js` dòng ~97: `<h2>🚢 CKAD: Certified Kubernetes Application Developer</h2>`
  - `js/views/toeiclr.js` dòng ~79: `<h2>🎧 TOEIC Listening &amp; Reading</h2>`
- Tab Tổng quan của #/ckad có 4 thẻ số liệu (số đề, số lab đã pass, số câu trắc nghiệm…). Ở 360px mỗi thẻ chiếm trọn một hàng cao ~110 px, mất gần cả màn hình.

## Việc cần làm
1. Đổi tiêu đề trang của hai view sang `<h1>`, giữ nguyên giao diện.
   - `.page-head h1` trong css/base.css đã có style.
   - Nếu chữ to hơn thì chỉnh trong CSS của view; kiểm tra ở 360px.
   - Các `<h2>` bên dưới giữ đúng thứ bậc.
2. Thẻ số liệu tab Tổng quan #/ckad:
   - ở ≤ 640px xếp lưới 2 cột (`grid-template-columns: repeat(2, minmax(0, 1fr))`);
   - số và nhãn vẫn đọc được, không tràn.
3. Không đổi nội dung, dữ liệu hay hành vi khác.

## Luật
- Chỉ sửa file trong Owns. Selector CSS bắt đầu bằng `.view-ckad` / `.view-toeiclr`. Màu chỉ dùng biến CSS.
- Responsive tới 360px, không tràn ngang. Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/views/ckad.js js/views/toeiclr.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE` + Notes ngắn.

## Notes
- Changed `<h2>` to `<h1>` in page-head for both ckad.js (line 97) and toeiclr.js (line 79)
- Added responsive grid for `.ck-stats` in ckad.css: auto-fit grid on desktop, 2-column grid at ≤640px
- Validation passes: `OK — không có lỗi.`Reviewed-by: verify-only (code/UI task)
