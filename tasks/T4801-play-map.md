# T4801 — Bản đồ track #/play/map + boss chương

Status: DONE
Agent: kilo
After: T4802
Owns: `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`, `js/core/data-manifest.js`, `scripts/check-budget.js`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 11** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 11 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- 2026-12-31 integrator: chuyển từ claude sang agent free (người dùng: "claude giữ token"). Đọc kỹ plan Task tương ứng + spec; App.game và view play đã có (6e9ddd05). Không mở trình duyệt; integrator kiểm UI sau.
Reviewed-by: verify-only (code/UI task)
- 2026-12-31 integrator: After đổi T4800 → T4802 (T4802 làm trước để mở khoá nội dung step; cả hai cùng sửa play.js nên chạy nối tiếp).
