# T3967 — Quiz: lưu câu sai + chip học lại (UX-02 phần a)

Status: DONE
Agent: kilo
Owns: `js/views/quiz.js`

Làm mục (a) của UX-02 trong docs/drafts/plan-v5/analyze-ux-flow.md: lưu wrongIds vào quizHistory giống exam.js, màn kết quả mỗi câu sai có chip dẫn tới bài học/câu hỏi cùng topic, nút 'Làm lại các câu sai'.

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
- `finish()` (~line 579): thêm `wrongIds` vào `App.store.addQuizResult()` (giống exam.js).
- `resultHtml()` (~line 439-470): mỗi câu sai trong `<details.quiz-wrong-item>` hiện 2 chip:
  1. `📘 Học: <bài học>` → `#/learn/<id>` (lấy từ `App.lite('lessons')` lọc theo `track === topicId` hoặc `tags` chứa topic).
  2. `📚 <topic> (câu hỏi)` → `#/bank/<topic>`.
- `App.i18n.add()` vi/en (`quiz.resultActionsRetry`): đổi nhãn nút thành "Làm lại các câu sai ({n})" / "Retry wrong answers ({n})"; nút `#quizRetryWrong` dùng `App.t()` để render động.
- Validation: `node --check js/views/quiz.js` OK; `node scripts/validate.js` → "OK — không có lỗi."; `check-owned` pass.
Reviewed-by: verify-only (code/UI task)
