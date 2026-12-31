# T4798 — Trận tối phần 3: Boss phỏng vấn + tổng kết

Status: DONE
Agent: claude
After: T4797
Owns: `js/views/play.js`, `css/views/play.css`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 8** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 8 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- claude (writer + adversarial review subagent + integrator check), 2026-12-31: phần 3 Boss (câu đầu tiên trong related là question, ưu tiên chưa known; needTopics + hasTopics, lỗi → mục Liên hệ phỏng vấn; mic App.speech, Trả lời trong đầu, tham chiếu **Tóm tắt:**, tự chấm 1–5 qua App.game.setStatus; XP.boss 1 lần/câu/ngày; Chấm bằng AI chỉ khi bấm) + tổng kết (XP phiên, thanh cấp, chuỗi, huy hiệu mới có prefers-reduced-motion, markSeen, log play 1 lần, part 4, nạp sẵn track bài mai). Trình duyệt: daily.xp 64 = XP phiên, play 1, dashboard "Đã xong hôm nay".
