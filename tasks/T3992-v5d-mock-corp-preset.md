# T3992 — Mock: preset 'Tập đoàn lớn' (test IQ/TOEIC + kỹ thuật + lãnh đạo)

Status: DONE
Agent: kilo
Owns: `js/views/mock.js`

Thêm 1 preset trong #/mock mô phỏng quy trình tập đoàn lớn: vòng 1 trắc nghiệm nhanh (lấy câu từ App.quiz() topic osnet/core/sql, 10 câu, bấm giờ), vòng 2 kỹ thuật (câu hỏi core/spring/osnet/sql level mid), vòng 3 lãnh đạo/HR (behavioral). Dùng lại cơ chế preset có sẵn, không tạo hệ thống mới. Không gọi AI tự động.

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
- Thêm preset `corp` (🏢 'Tập đoàn lớn') vào mảng PRESETS (js/views/mock.js): topics core/spring/osnet/sql, coding:false, corp:true, quizCount:10.
- Thêm cfg.corp; buildItems() khi corp xây 3 vòng: (1) trắc nghiệm nhanh 10 câu từ App.lite('quiz') topic osnet/core/sql; (2) kỹ thuật S.cfg.count câu core/spring/osnet/sql level mid; (3) lãnh đạo/HR 5 câu behavioral. Mỗi item gán field `round` (1|2|3).
- startSession(): thêm nhóm 'quiz' vào App.need khi có item quiz; thêm App.quiz() vào byId map để lấy full object.
- showQuestion(): render quiz qua renderQuizPanel(d, L) (đáp án A–D, phản hồi đúng/sai + đáp án đúng + giải thích), huy hiệu vòng, ẩn nota/showAnswer/mic/AI. Nút 'Câu tiếp theo' hiện sau khi chọn.
- bindSession(): delegation click [data-qopt] gọi quizPick(); nút mockQuizNext gọi rate(root, 0); phím 1–4 chọn đáp án vòng quiz.
- rate(): vòng quiz chấm nhị phân (5 đúng / 0 sai hoặc chưa chọn).
- renderSummary():resolve item quiz qua App.quiz() để tra recap.
- i18n: thêm khóa mock.corp/roundQuiz/roundTech/roundBehav/quizNext/quizPick/quizCorrect/quizWrong/quizCorrectAns/quizRound (vi + en).
- Chỉ sửa js/views/mock.js (file sở hữu). Không chạm data, core, index.html, base.css, data-manifest.
- node --check js/views/mock.js OK; node scripts/validate.js → OK — không có lỗi; node scripts/check-owned.js → OK (no js/data file owned).Reviewed-by: verify-only (code/UI task)
