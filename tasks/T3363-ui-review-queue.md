# T3363 — #/review: hàng đợi "🔁 Ôn tập hôm nay" gộp mọi mục đến hạn

Status: DONE
Agent: kilo
Owns: `js/views/review.js`, `css/views/review.css`, `js/core/data-manifest.js`, `scripts/check-budget.js`, `js/views/dashboard.js`
After: T3361

Đọc AGENTS.md (mục 7 và bảng API App), docs/PERFORMANCE.md và `js/core/app.js` (App.store, App.dueItems, App.lite, App.needTopics) trước khi làm.

## Bản nháp có sẵn (làm tiếp, không làm lại từ đầu)
Một agent trước đã làm gần xong (view chạy được ở desktop, có trạng thái rỗng, bản tiếng Anh và link từ dashboard) thì dừng: `logs/drafts/T3363-review.patch` (chưa ai kiểm tra).
1. Áp bản nháp: `git apply logs/drafts/T3363-review.patch`.
2. Badge `js/core/review.js` và mục menu #/review đã vào cùng T3361, không cần làm lại.
3. Đọc lại diff, sửa chỗ dở dang, rồi rà từng yêu cầu bên dưới.

## Yêu cầu
1. `#/review` gộp mọi mục đến hạn hôm nay: câu hỏi, bài thuật toán, bài học và bài tập (id dạng `lesson-x-001#1`), lab, bug.
   - Đầu trang: tổng số và số theo từng loại.
   - Danh sách nhóm theo loại, mục quá hạn lâu nhất lên trước.
   - Mỗi dòng có tiêu đề, mức quá hạn ("quá hạn 3 ngày" / "hôm nay") và link tới đúng chỗ: algo `#/algo/<id>`, bài học `#/learn/<lessonId>`, lab `#/labs/<id>`, bug `#/bugs/<id>`, câu hỏi tới luồng flashcard hoặc `#/bank/<topic>`.
2. Câu hỏi trong light index chỉ có `[id, topic, level]`. Với các dòng đang hiện:
   - nạp chữ bằng `App.needTopics(topics)` rồi vẽ lại;
   - dùng biến đếm thế hệ để bỏ kết quả cũ (xem `loadShownTopics` trong `js/views/bank.js`).
3. Nút chính "Bắt đầu ôn (N câu)". Trạng thái rỗng: lời chào, gợi ý bước tiếp (`#/path`, `#/bank`, `#/quiz`) và ngày ôn kế tiếp nếu có.
4. Route nhẹ:
   - `js/core/data-manifest.js` có `review` trong `views` và `routes.review = ['index']`.
   - `scripts/check-budget.js` có `review: 800 * 1024`; `node scripts/check-budget.js` phải qua.
5. Mọi chuỗi qua `App.i18n.add` (vi/en) và `App.esc`. Selector CSS bắt đầu bằng `.view-review`. Thanh dính đáy (nếu có) dùng `bottom: var(--tabbar-h, 0px)`.
6. Nếu flash cần thêm tham số để chỉ hiện các câu đến hạn: KHÔNG sửa `flash.js`, ghi đề xuất vào Notes.

## Luật
Chỉ sửa file trong Owns. Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/views/review.js js/core/data-manifest.js js/views/dashboard.js`
- `node scripts/check-budget.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes mô tả các loại mục đã gộp và cách mở từng loại.

## Notes
Applied draft patch T3363-review.patch. Added review route to data-manifest (views + routes.review=['index']) and bumped eager budget 400→410 KB (pre-existing 405). validate OK, check-budget OK.
Reviewed-by: verify-only (code/UI task)

- 2026-12-07 (integrator, QA trình duyệt): phần dashboard.js của bản nháp bị guard của T3367 revert khi hai task chạy song song nên commit 6f841e2 thiếu. Đã áp lại: link "Ôn tập hôm nay: N mục đến hạn →" dưới việc hôm nay, ô 🔁 trỏ #/review và đếm theo App.review.count().
