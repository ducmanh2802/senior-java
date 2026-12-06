# T3358 — UI: lỗi hiển thị ở #/freelance, #/toeic, #/pricing, #/interview

Status: DONE
Notes: Fixed screening object render (sample.modelAnswer); toeic kbd escaping; pricing badge color var(--accent); interview var(--card)->var(--surface), iv-bar top/background; mic-btn #fff->var(--surface). Unrelated pre-existing errors (labs-incident.js, quiz-ccap-2.js) block full validate.
Agent: kilo
Owns: `js/views/freelance.js`, `js/views/toeic.js`, `css/views/toeic.css`, `css/views/pricing.css`, `css/views/interview.css`

Đọc AGENTS.md (mục 7) trước khi làm. Nguồn: audit giao diện 06/12.

## Lỗi cần sửa
1. **P1 #/freelance**: phần screening hiện "CÂU TRẢ LỜI MẪU (TIẾNG ANH) [object Object]" 5 lần. `js/views/freelance.js` khoảng dòng 236–239 đưa cả object screening vào `App.md`. Xem cấu trúc dữ liệu trong `js/data/freelance-*.js` rồi dùng đúng trường câu trả lời mẫu (ví dụ `sample.modelAnswer`).
2. **P2 #/toeic**: trang hiện chữ thô `<kbd>1</kbd>–<kbd>8</kbd> luyện part`, `<kbd>M</kbd>`, `<kbd>?</kbd>`. `toeic.js` khoảng dòng 1209–1211 gọi `esc()` sau khi đã chèn HTML. Escape chuỗi trước, rồi thay placeholder `{k}` bằng HTML `<kbd>`.
3. **P2 #/pricing**: badge "Mùa phỏng vấn" và "Tiết kiệm nhất" gần như không đọc được (tương phản 1,08:1 ở light, 1,29:1 ở dark). `css/views/pricing.css` dòng ~5 dùng `color: var(--accent-text)` trên nền `--accent-soft`. Đổi sang `var(--accent)` hoặc token khác đạt ≥ 4,5:1 ở cả hai theme.
4. **P2 #/interview**: `var(--card)` không tồn tại (`css/views/interview.css` dòng ~78, 81, 149), nên nền phần tổng kết và bong bóng hội thoại trong suốt. Đổi sang `var(--surface)`. Thanh `.iv-bar` dính dùng `top: 64px`: đổi sang `top: var(--topbar-h)` với nền đặc.
5. Nút `.mic-btn.recording` ở interview và toeic dùng `#fff`: đổi sang token, tương phản ≥ 4,5:1 ở dark mode.
6. #/toeic "Bảng format": `.tw-table { min-width: 380px }`. Từ 06/12 css/base.css đã cho `.table-wrap` cuộn ngang ở mọi nơi; kiểm tra bảng không còn làm tràn trang ở 360px.

## Luật
- Chỉ sửa file trong Owns; selector CSS bắt đầu bằng `.view-<view>`, màu qua biến CSS (danh sách token ở đầu css/base.css).
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
`node --check js/views/freelance.js js/views/toeic.js`; `node scripts/validate.js` → OK. KHÔNG commit. Xong: `Status: DONE`, Notes ghi từng mục.

## Notes
Reviewed-by: verify-only (code/UI task)
Verify-failed: 2026-12-06 15:06:03
Integrator (2026-12-06): verify failures came from other in-progress tasks (labs-incident.js, lessons flow); validate OK on HEAD + this task's files, browser smoke test at 360px passed. Committed by integrator.
