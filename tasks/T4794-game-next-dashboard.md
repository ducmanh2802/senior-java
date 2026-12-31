# T4794 — nextLesson dùng chung + thẻ "Hôm nay" trên dashboard

Status: DONE
Agent: claude
After: T4793
Owns: `js/core/game.js`, `scripts/test-game.js`, `js/views/dashboard.js`, `js/views/learn.js`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 4** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 4 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- 2026-12-31 claude (writer + adversarial review subagent + integrator check): `App.game.nextLesson()` (ghim track → plan #/assess → PATH theo order → thứ tự lite; provisional khi chưa nạp PATH); dashboard: thanh XP hôm nay + 🔥 + Lv, gợi ý "+N XP" chia chung trần 60 XP ngoài game, lời chào firstRun, missionDone theo daily.goal; dòng Trận tối chỉ hiện khi 'play' có trong DATA_MANIFEST.views (T4795). Learn TOC "Học tiếp" dùng nextLesson. game.js 9.4 KB (trần 12 KB), eager 407/420 KB. test-game 32/32. Kiểm trình duyệt #/ #/learn #/roadmap #/account ở 360px + 1280px, sáng/tối: 0 lỗi console. Còn lại: jdToday tự chọn bài riêng (chưa dùng nextLesson); i18n key dash.stToday không còn dùng.
