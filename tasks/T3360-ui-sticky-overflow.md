# T3360 — UI: header dính chui dưới topbar, tràn ngang ở 360px (quiz, exam, aws, ckad, sdlc, learn)

Status: DONE
Agent: kilo
Owns: `css/views/quiz.css`, `css/views/exam.css`, `css/views/aws.css`, `css/views/ckad.css`, `css/views/sdlc.css`, `css/views/learn.css`

Đọc AGENTS.md (mục 7) trước khi làm. Nguồn: audit giao diện 06/12.

## Lỗi cần sửa
1. **Header dính chui dưới topbar.** Topbar cao 57px trên desktop và 107px ở ≤ 640px. Từ 06/12 css/base.css có token `--topbar-h` mang đúng giá trị này. Các chỗ sai:
   - `quiz-head` và header của ckad dùng `top: 64px`.
   - `exam-head` và `aws-head` dùng `top: 0`, nên đồng hồ thi bị che, kể cả trên desktop.
   - Các header nền 92% trong suốt, nên câu hỏi lộ qua dưới dòng "Điểm: 0".

   Sửa: mọi header dính dùng `top: var(--topbar-h)` và nền đặc `var(--surface)`.
2. **Tràn ngang ở 360px:**
   - `#/learn` rộng 385px: tiêu đề dài như "LazyInitializationException" kéo giãn cột `1fr` của `.ln-list a`. Dùng `minmax(0, 1fr)` và cho `.ln-title { overflow-wrap: anywhere; }`.
   - `#/quiz` rộng 370px: chip "🧭 Nhập môn công nghệ (cho người mới) 25" có `nowrap`. Cho chip được xuống dòng.
   - `#/sdlc` rộng 372px: badge "Ngân hàng bán lẻ — hạ tầng hybrid AWS / on-prem". Dùng `white-space: normal`.

## Luật
- Chỉ sửa file trong Owns; selector bắt đầu bằng `.view-<view>`, màu qua biến CSS.
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
`node scripts/validate.js` → OK. KHÔNG commit. Xong: `Status: DONE`, Notes ghi từng selector đã sửa.

## Notes
Đã sửa các selector sau:

**quiz.css:**
- `.view-quiz .quiz-head`: `top: 64px` → `top: var(--topbar-h)`; thêm `background: var(--surface); border-bottom: 1px solid var(--border)`
- Media query `@media (max-width: 560px)`: `.view-quiz .quiz-head { top: 56px; }` → `top: var(--topbar-h)`
- Media query `@media (max-width: 360px)`: `.view-quiz .quiz-head { top: 56px; }` → `top: var(--topbar-h)`
- Thêm `.view-quiz .quiz-setup .chip { white-space: normal; }` cho chip xuống dòng

**exam.css:**
- `.view-exam .exam-head`: `top: 0` → `top: var(--topbar-h)`; thêm `background: var(--surface); border-bottom: 1px solid var(--border); padding-bottom: 8px; margin-bottom: 8px`

**aws.css:**
- `.view-aws .aws-head`: `top: 0` → `top: var(--topbar-h)`; thêm `background: var(--surface); border-bottom: 1px solid var(--border); padding-bottom: 8px; margin-bottom: 8px`

**ckad.css:**
- `.view-ckad .ck-bar`: `top: 64px` → `top: var(--topbar-h)`; thêm `background: var(--surface); border-bottom: 1px solid var(--border); padding: 8px 0`

**sdlc.css:**
- `.view-sdlc .sd-step`: `white-space: nowrap` → `white-space: normal`

**learn.css:**
- `.view-learn .ln-list a`: `grid-template-columns: 24px 1fr auto` → `grid-template-columns: 24px minmax(0, 1fr) auto`
- Thêm `.view-learn .ln-title { overflow-wrap: anywhere; }`

Lưu ý: `node scripts/validate.js` báo lỗi ở `labs-incident.js` (lỗi cú pháp có sẵn từ trước) và `index-light.js` đã cũ (cần chạy `build-light-index.js` nhưng bị chặn do lỗi labs-incident.js). Các lỗi này không liên quan đến thay đổi CSS của task này.
Reviewed-by: verify-only (code/UI task)
Verify-failed: 2026-12-06 15:25:55
Integrator (2026-12-06): committed; #/sdlc still 371px wide at 360px (another element than .sd-step), follow-up in the UI upgrade work.
