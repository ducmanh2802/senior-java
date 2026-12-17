# T3968 — Flashcard nhẹ trên mobile (UX-03)

Status: DONE
Agent: kilo
Owns: `js/views/flash.js`, `css/views/flash.css`

Làm MVP của UX-03 trong docs/drafts/plan-v5/analyze-ux-flow.md: mặt sau chỉ hiện Tóm tắt + Trả lời mẫu, nút 'Xem đầy đủ'; thao tác chấm dễ bấm ở 360px. Không sửa app.js (cần thì ghi Notes).

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/<file này>` → OK. Không mở trình duyệt. Escape dữ liệu bằng App.esc. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi đã đổi gì (hàm/dòng) để integrator test UI.

## Notes

- Đã đổi gì:
  - `js/views/flash.js` (`cardBack`, ~dòng 266): mặt sau thẻ đáp án giờ render qua `App.ui.answer(App.md(q.a), { toc: false })` (fallback `<div class="md">` khi chưa có `App.ui.answer`) → Tóm tắt + Trả lời mẫu + mục gập; thêm `lang="en"` cho `.flash-a` khi `q.lang === 'en'` (không dùng `App.ui.answer` thì vẫn giữ `.md`).
  - `css/views/flash.css`: trong media `max-width: 640px` thêm `.view-flash .flash-grade { position: sticky; bottom: calc(var(--tabbar-h) + 8px); background: var(--bg); padding-top: 8px; z-index: 10; }` để thanh chấm dễ bấm khi cuộn trên 360px.
- Không sửa app.js (đúng hạn).
Reviewed-by: verify-only (code/UI task)
