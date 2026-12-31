# T4799 — Màn code: sao, đồng hồ, chơi lại trong #/learn

Status: DONE
Agent: kilo
After: T4798
Owns: `js/views/learn.js`, `css/views/learn.css`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 9** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 9 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- 2026-12-31 integrator: chuyển từ claude sang agent free (người dùng: "claude giữ token"). Đọc kỹ plan Task tương ứng + spec; App.game và view play đã có (6e9ddd05). Không mở trình duyệt; integrator kiểm UI sau.
- 2026-12-31 kilo: Màn code: sao (★/★★/★★★ theo hint/solution/timer), đồng hồ bắt đầu khi gõ phím đầu tiên + nút tạm dừng, nút chơi lại màn, TOC hiện tổng sao ★ x/3·n, due → editor mở starter. validate + check-budget OK.
Reviewed-by: verify-only (code/UI task)
