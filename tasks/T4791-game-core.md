# T4791 — Lõi App.game: XP, cấp, mục tiêu, chuỗi, thẻ đóng băng, backfill, huy hiệu, sao

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review subagent + integrator check)
Owns: `js/core/game.js`, `scripts/test-game.js`, `index.html`, `scripts/browser-shim.js`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 1** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 1 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- Claude 31/12/2026: js/core/game.js (8177 B, GAME_START 2027-01-01), scripts/test-game.js 27 test, index.html script tag, browser-shim in-memory localStorage, CI chạy test-game. Reviewer sửa 7 lỗi: hoãn thẻ đóng băng khi phiên đăng nhập chưa khôi phục (storageKey sjp.auth), setStars cùng thứ tự với merge, ngày vừa goal vừa freeze, award trước GAME_START, first-run trước khi đồng bộ, test phụ thuộc thứ tự, kích thước. Integrator: test lại 27/27, smoke file:// (backfill 6 ngày → 54 XP, streak 6, 0 lỗi console).
- Ghi nhớ cho task sau: game.js gần chạm 8 KB → Task 4 nâng trần game.js lên 12 KB và BUDGET_EAGER 410 → 420 KB (ghi lý do trong check-budget.js). Freeze áp dụng từ onStatus idle không báo UI: view tự kiểm daily[hôm qua].freeze. firstRun() chỉ hiện chào khi xp > 0. Đường offline phải truyền s=1.
