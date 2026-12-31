# T4797 — Trận tối phần 2: Màn mới theo thẻ

Status: DONE
Agent: claude
After: T4796
Owns: `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 7** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 7 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- claude (writer + adversarial review subagent + integrator check), 2026-12-31: phần 2 Màn mới theo thẻ (splitCards, assignChecks khớp từ ≥ 4 ký tự không dấu, mỗi thẻ ≤ 1 câu, còn lại vào tail; tim/combo ×1/×1.5/×2; XP.card, XP.cardQ × combo, XP.newLesson chỉ khi bài chưa có progress lúc bắt đầu, XP.noHeart chỉ khi trạng thái bài đổi thật). Bảng rộng/~~~flow cuộn ngang trong thẻ. Còn lại: mở 2 tab cùng phiên có thể trả XP thẻ hai lần (edge case).
