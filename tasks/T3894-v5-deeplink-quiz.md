# T3894 — Sửa deep link quiz/dashboard (UX-01 phần a)

Status: DONE
Agent: kilo
Owns: `js/views/quiz.js`, `js/views/dashboard.js`

Làm mục (a) của UX-01 trong docs/drafts/plan-v5/analyze-ux-flow.md. Các mục khác của UX-01 ghi vào Notes nếu thấy cần.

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

UX-01 (a) — deep link quiz/dashboard, đã áp vào 2 file sở hữu:

1. `js/views/quiz.js` (render, ~dòng 707): khi route `#/quiz/<topicId>` và `params[0]` là topic id tồn tại trong `App.topics()` thì gán `Q.topics = [params[0]]` để màn setup chọn sẵn chủ đề thay về mảng rỗng.
2. `js/views/dashboard.js` (`assessToday`, ~dòng 799): mục quiz của plan assess liên kết `'#/quiz/' + encodeURIComponent(it.id)` thay vì bare `'#/quiz'`, nên deep link mang theo id chủ đề.

Không sửa file khác (core, index.html, base.css, data-manifest). Không thêm/sửa dữ liệu câu hỏi nên không chạy build-light-index.js.
`node --check` cả 2 file OK; `node scripts/validate.js` → OK; `check-owned` thoát 0 (không có js/data file sở hữu).
Reviewed-by: verify-only (code/UI task)
