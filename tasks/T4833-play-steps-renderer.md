# T4833 — Trận tối: chơi màn thật (LESSON_STEPS) trong phần 2 + hoàn thiện check-steps

Status: DONE
Agent: claude
Owns: `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`, `scripts/check-steps.js`, `scripts/test-steps.js`, `.github/workflows/ci.yml`, `AGENTS.md`
After: T4802

Thuộc dự án "Học như chơi game" (spec `docs/superpowers/specs/2026-12-31-game-learning-design.md` mục 5.2 Phần 2 + 5.5; plan Task 12 Step 1, 5, 6). T4802 chỉ làm schema, manifest và validator. Nó không làm renderer: không file nào trong `js/views`/`js/core` đọc `window.LESSON_STEPS`, nên khoảng 550 step của 15 track không hiện cho người dùng. Validator cũng có lỗi: kiểm "id tăng dần" gộp mọi file (411 cảnh báo sai), chạy `process.exit` ngay khi được `require`, chưa kiểm độ rải đáp án predict, chưa kiểm track của id.

## Notes

**play.js (phần 2 "Màn mới")**
- Hàm thuần mới trên `App.play`: `stepOk`, `attachSteps`, `normBlank`, `blankRight`, `orderShuffle`, `orderRight`, `taplineRight`. `deck(cards, as, again, sp)` nhận thêm `sp`; không có `sp` thì kết quả giữ nguyên như cũ.
- Step gắn vào thẻ đầu tiên có tiêu đề trùng nguyên văn `heading` (`''` là đoạn mở đầu). Không khớp thì chơi sau thẻ cuối. Step sai schema bị bỏ qua.
- Thứ tự mỗi thẻ: thẻ, các step của thẻ, câu kiểm tra. Thẻ có step được mở sẵn, nút "Thử tay", không có "Đọc lại".
- Nạp `st:steps-<track>.js` song song với file bài. Thiếu file hoặc mạng lỗi thì vẫn chơi bài (không có step). Ngày mai nạp sẵn luôn file step.
- Trạng thái: `L.sp` được chốt một lần cho mỗi màn, chỉ lưu khi file step đã nạp. Màn đã chơi dở từ trước bản này thì không thêm step, để `pos` không lệch. `L.sa[id]` lưu đáp án của từng step. Reload không trả XP lần hai và bỏ qua step đã trả lời.
- Cách chấm giống câu kiểm tra: đúng được `XP.cardQ × combo`, sai mất 1 tim, học lại thì tính qua `relearnGain`.
- 4 dạng:
  - predict: dùng lại `quizItem`, phím 1–4.
  - order: chạm từng dòng từ pool, phím số để chọn, Backspace bỏ dòng cuối. Thứ tự trộn lấy seed từ id nên cố định, không bao giờ trùng thứ tự gốc.
  - tapline: mỗi dòng code là một nút bật/tắt, phím 1–9.
  - blank: mỗi ô `___` là một `<input>`; Enter sang ô trống kế tiếp, đủ ô thì kiểm tra. So khớp bỏ mọi khoảng trắng, không phân biệt hoa thường.
  - Tổng kết đếm cả step và liệt kê step sai kèm đáp án đúng.
- Sau khi step mở, focus đặt vào chính step, không vào nút đáp án. Nếu không, lần Enter thứ hai sẽ trả lời luôn.

**check-steps.js**
- Tách lõi thuần `checkSteps(entries, lessonsById)`. CLI chỉ chạy khi `require.main === module`.
- Id tăng dần và track khớp tên file được kiểm riêng từng file.
- Đếm độ rải đáp án predict theo file (≥ 5 predict, > 40% cùng chỉ số thì cảnh báo).
- Thêm lỗi: hai dòng order giống nhau, tapline trỏ vào dòng trống, `____` (≥ 4 dấu gạch dưới), `lesson` thuộc track khác, file ghi đè mảng `LESSON_STEPS`.
- `field-not-for-type` tạm để cảnh báo vì 11 step cũ vi phạm: step-db-002/008/012, step-microservices-001/004/008/012/015/019/023/027.
- Cảnh báo giảm từ 411 xuống 16 (field-not-for-type 11, predict-spread 5).
- AGENTS.md §19 cập nhật luật chơi và luật validator; CI có thêm bước `node scripts/test-steps.js`.

**Kiểm tra**
- test-play 67/67 (cả khi `TZ=America/New_York`), test-steps 100/100, test-game 32, test-sync 26. validate in "OK — không có lỗi.". check-budget: play 742/800 KB.
- Trình duyệt, lesson-core-003 ở 360px tối và lesson-core-005 ở 1280px sáng: chơi đủ 4 dạng.
  - Đúng/sai và tim đúng; XP theo combo: +5, +0, +5, +8, +10.
  - Reload giữa chừng: XP không đổi, `L.sp` giữ nguyên.
  - Ô trống nhận đáp án viết hoa có khoảng trắng.
  - 0 lỗi console, không tràn ngang. `#/play` và `#/play/map` vẫn chạy.

Reviewed-by: Claude adversarial review (workflow: 2 writer + 2 reviewer, kiểm bằng mutation) + integrator browser QA
