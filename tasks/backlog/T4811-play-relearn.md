# T4811 — Trận tối: nút "Học lại theo thẻ" chơi lại phần 2 cho bài đó

Status: TODO
Agent: kilo
Owns: `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`
After: T4801

Spec `docs/superpowers/specs/2026-12-31-game-learning-design.md` mục 5.2 Phần 1: khi người chơi trả lời 0/2 câu của một bài ôn, nút **"Học lại theo thẻ"** phải mở lại **màn thẻ của phần 2 cho chính bài đó** (dùng lại máy thẻ của phần 2 trong `js/views/play.js`: splitCards, assignChecks, tim/combo), **không** cộng `XP.newLesson` (+20) vì bài đã có progress; cuối màn vẫn `App.game.setStatus(lessonId, 'known')`. Hiện nút này chỉ mở `#/learn/<id>`.

- Sau khi học lại xong, quay về đúng chỗ của phần 1 (bài ôn tiếp theo hoặc màn tổng kết phần 1), không đổi `session.part`.
- XP thẻ/câu khi học lại: theo luật chống cày của spec A2 (chỉ trả khi trạng thái thật sự đổi); ghi rõ lựa chọn vào Notes.
- Thêm test thuần vào `scripts/test-play.js` cho phần logic tách được (ví dụ hàm quyết định XP khi học lại).

Nghiệm thu: `node --check js/views/play.js`; `node scripts/test-play.js`; `node scripts/test-game.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi; `node scripts/check-owned.js tasks/T4811-play-relearn.md` → `check-owned: OK`. Không mở trình duyệt.

## Notes
- 2026-12-31 integrator: After đổi T4802 → T4801 (chuỗi play.js: T4802 → T4801 → T4811 → T4817).
