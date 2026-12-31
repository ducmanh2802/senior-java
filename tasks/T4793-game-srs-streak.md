# T4793 — Sửa lỗi kẹt hàng ôn + một con số streak ở mọi màn hình

Status: DONE
Agent: claude
After: T4792
Owns: `js/views/learn.js`, `js/views/bugs.js`, `js/views/roadmap.js`, `js/views/account.js`, `js/views/speak.js`, `js/views/dashboard.js`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 3** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 3 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- 2026-12-31 claude (writer + adversarial review subagent + integrator check): làm lại bài tập/bug đến hạn thì lên lịch lại (learn.js ranTests, bugs.js); một chuỗi duy nhất `App.game.streak()` ở dashboard/roadmap/account/speak (nhãn "ngày đạt mục tiêu"); thông báo 🧊 thẻ đóng băng trên dashboard (mỗi ngày báo 1 lần, flag `sjp.game.freezeNote`, cũng kiểm tra sau sync idle); roadmap có dòng "N bài học đến hạn → Trận tối" (#/play, có từ T4795). Tên tiếng Anh tạm "Evening run", T4795 chốt theo nav.play.
