# T4792 — Đồng bộ game.stars + giữ daily.note khi merge

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review subagent + integrator check)
Owns: `js/core/auth.js`, `js/core/app.js`, `scripts/test-sync.js`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 2** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 2 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- Claude 31/12/2026: auth.js merge cho game.stars (s cao hơn, rồi verified hơn self, rồi ms thấp hơn) và daily.note dạng chuỗi (local là chuẩn, '' = xoá); app.js normalize bảo đảm data.game.stars. test-sync 26/26 (thêm test thứ tự, normalize không đè dữ liệu). Reviewer sửa: note rỗng bị ghi đè bởi cloud, thứ tự tie khác setStars, thiếu test normalize. Còn lưu ý: note không có timestamp nên hai máy cùng có note một ngày không hội tụ (chấp nhận).
