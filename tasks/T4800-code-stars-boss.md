# T4800 — Màn code cho boss: sao/đồng hồ ở #/bugs và #/clean

Status: DONE
Agent: kilo
After: T4799
Owns: `js/views/bugs.js`, `js/views/clean.js`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 10** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 10 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- 2026-12-31 integrator: chuyển từ claude sang agent free (người dùng: "claude giữ token"). Đọc kỹ plan Task tương ứng + spec; App.game và view play đã có (6e9ddd05). Không mở trình duyệt; integrator kiểm UI sau.
- Đã thực hiện Task 10 Step 1 (không cần `?boss`):
  + `js/views/bugs.js` & `js/views/clean.js`: đồng hồ tự chạy ở lần gõ phím đầu tiên trong editor (định dạng mm:ss, nút tạm dừng/tiếp tục/bắt đầu, tạm dừng mất điều kiện ★★★), cờ `hintsShown`/`solutionShown`, công thức sao như Task 9 (★ qua test, ★★ không gợi ý/lời giải, ★★★ trong `max(8, round(minutes×0,6))` phút), đường offline chỉ ★ (`self: 1`), `n = setStars(id, …)`, XP: lần đầu qua (+`XP.chapterBoss`) cộng `n × XP.chapterBossStar`, nút "Chơi lại màn" reset starter/đồng hồ/gợi ý, hiển thị sao trên danh sách và thanh bài tập, thông báo XP sau lần sao mới.
  + Thêm i18n key (vi/en) và CSS `.bg-ex-meta`/`.cl-ex-meta` (sao, đồng hồ, nút).
- `node --check` cả hai file OK; `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-budget.js` → OK; `node scripts/check-owned.js` → OK (không sở hữu js/data).
Reviewed-by: verify-only (code/UI task)
