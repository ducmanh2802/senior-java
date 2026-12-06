# T3356 — UI #/bank: danh sách "Tất cả" không có chữ, nút 🎤 hỏng, chip Câu lõi

Status: TODO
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
