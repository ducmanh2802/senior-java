# T3356 — UI #/bank: danh sách "Tất cả" không có chữ, nút 🎤 hỏng, chip Câu lõi

Status: DONE
Agent: kilo
Owns: `js/views/bank.js`, `css/views/bank.css`

Đọc AGENTS.md (mục 7) trước khi làm. Nguồn: audit giao diện 06/12 (ảnh chụp trong máy integrator).

## Lỗi cần sửa
1. **P1 — danh sách "Tất cả" chỉ hiện số thứ tự, topic, level, không có câu hỏi.** `mergedQuestions()` dùng `App.lite('questions')`, mà dòng light chỉ có `[id, topic, level]`; danh sách không bao giờ vẽ lại. Từ 06/12 app không tự tải nền ngân hàng câu hỏi nữa, nên danh sách sẽ trống mãi.
   Cách sửa: sau khi vẽ một trang danh sách, lấy các topic của những câu đang hiện. Nếu `!App.hasTopics(topics)` thì hiện trạng thái "Đang tải câu hỏi…" trong các card, gọi `App.needTopics(topics).then(vẽ lại)`. Dùng biến đếm thế hệ để bỏ kết quả cũ khi người dùng đổi bộ lọc hay rời trang. **Không** gọi `App.need(['questions'])` khi vừa vào trang (5,4 MB brotli); chỉ nút "Tìm cả trong đáp án" mới được tải cả ngân hàng (giữ như cũ).
2. **P1 — nút "🎤 Nói" trong "✍️ Luyện trả lời" không chạy, không có nhãn.** Khoảng dòng 292–293 thiếu một dấu `"`: DOM ra `data-mic="core-001 aria-label=" Đọc=""…`. Sửa thành `esc(q.id) + '" aria-label="'` và kiểm tra `toggleMic()` tìm thấy câu.
3. **"⭐ Câu lõi (0)"**: từ 06/12 `App.lightIndex().core` đã có 392 id. Kiểm tra lại `isCore()` và bộ đếm, cả ở chế độ "Tất cả" lẫn khi lọc topic. Nếu tra mảng chậm thì dựng `Set` một lần.
4. Mobile (≤ 640px): đầu card để số thứ tự và nút ☆/▾ trên cùng một hàng (`css/views/bank.css`).
5. Dark mode: `.chip-core.active` chữ trắng trên nền accent nhạt (khoảng 2,3:1). Dùng token màu có độ tương phản ≥ 4,5:1 ở cả hai theme.

## Luật
- Chỉ sửa file trong Owns; selector CSS bắt đầu bằng `.view-bank`, màu qua biến CSS.
- Không mở trình duyệt (AGENTS.md luật 9). Integrator sẽ chạy thử.

## Nghiệm thu
`node --check js/views/bank.js`; `node scripts/validate.js` → OK. KHÔNG commit. Xong: `Status: DONE`, Notes ghi từng mục đã sửa thế nào.

## Notes
- 1. Danh sách "Tất cả": `js/views/bank.js` đã bổ sung `loadShownTopics()` + `shownTopicsNeedingLoad()` — sau mỗi render, lấy topic của câu đang hiện; nếu `!App.hasTopics(topics)` hiện trạng thái "Đang tải câu hỏi…" trong card (`headHtml`) và gọi `App.needTopics(topics)` (chỉ tải file q:<file> của chủ đề, KHÔNG tải cả ngân hàng `questions`), rồi `renderList()` lại. Biến đếm thế hệ `topicLoadGen` được tăng trong `renderList`/`rebuildUI`/render/cleanup để bỏ kết quả tải cũ khi đổi bộ lọc hoặc rời trang. Không gọi `App.need(['questions'])` khi vào trang (giữ nút "Tìm cả trong đáp án" như cũ).
- 2. Nút 🎤: `js/views/bank.js` đã sửa thiếu dấu `"` trong `data-mic` → `'" aria-label="'` (đã có trong bản đang làm việc), và `toggleMic()` tìm câu qua `App.questions()` (được sau khi file chủ đề tải xong qua fix #1).
- 3. "⭐ Câu lõi": `js/views/bank.js` đã đổi `isCore()` dùng `coreIds()` — dựng `Set` một lần từ `App.lightIndex().core` (có 392 id trong `index-light.js`), `coreCount()` lọc trên `mergedQuestions()` theo topic, hoạt động cả ở "Tất cả" lẫn khi lọc chủ đề.
- 4. Mobile ≤ 640px: `css/views/bank.css` đã bổ sung `@media (max-width: 640px)` đặt `.bank-head` flex-wrap, số thứ tự + câu hỏi + ☆/▾ trên một hàng, `.bank-meta` (và `.bank-due`) xuống hàng riêng rộng 100%.
- 5. Dark mode: `css/views/bank.css` `.chip-core.active` đổi màu chữ `var(--on-accent, #fff)` → `var(--accent-text)` (đã định nghĩa trong `css/base.css`, độ tương phản ≥ 4,5:1 cả hai theme).

Kiểm tra: `node --check js/views/bank.js` OK. `node scripts/validate.js` báo lỗi chỉ trong file KHÔNG thuộc T3356 (`quiz-ccap-2.js`, `labs-incident.js` lỗi cú pháp; `index-light.js` cũ do agent khác thêm câu hỏi) — theo AGENTS.md luật 3 không được sửa file của người khác, các lỗi này không liên quan đến UI bank.
Reviewed-by: verify-only (code/UI task)
Verify-failed: 2026-12-06 15:24:14
Integrator (2026-12-06): verify failures came from other in-progress tasks (labs-incident.js, lessons flow); validate OK on HEAD + this task's files, browser smoke test at 360px passed. Committed by integrator.
