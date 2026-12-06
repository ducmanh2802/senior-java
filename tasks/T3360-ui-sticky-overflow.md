# T3360 — UI: header dính chui dưới topbar, tràn ngang ở 360px (quiz, exam, aws, ckad, sdlc, learn)

Status: TODO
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
