# T4796 — Trận tối phần 1: Ôn nhanh

Status: DONE
Agent: claude
After: T4795
Owns: `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 6** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 6 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- claude (writer + adversarial review subagent + integrator check), 2026-12-31: phần 1 Ôn nhanh (pickReview ≤ 4 bài / ≤ 3 track, quá hạn lâu nhất trước; 2 câu/bài xoay vòng theo progress.n; gradeReview 2→known/1→review/0→unknown qua App.game.setStatus; XP.reviewQ chỉ cho bài thật sự đến hạn lúc bắt đầu; hàng trống → log qclean; track lỗi → bỏ qua; index lỗi không lưu hàng rỗng cả ngày). test-play.js vào CI. Còn lại: nút "Học lại theo thẻ" vẫn mở #/learn/<id>, spec muốn chơi lại phần 2 cho bài đó (không +20 XP) → task sau.
