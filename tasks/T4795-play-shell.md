# T4795 — View play: khung, route, nav, tab điện thoại, màn hình chính, nhắc .ics

Status: DONE
Agent: claude
After: T4794
Owns: `js/views/play.js`, `css/views/play.css`, `js/core/data-manifest.js`, `scripts/check-budget.js`, `index.html`, `js/core/i18n.js`, `manifest.json`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 5** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 5 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- claude (writer + adversarial review subagent + integrator check), 2026-12-31: view #/play (home: XP/mục tiêu, 🔥, Lv, chọn track prefs.playTrack, 3 phần, mục tiêu 50–200, ⏰ Nhắc tải .ics RRULE DAILY + VALARM), nav nhóm Học + tab điện thoại "Ôn tập" → "Trận tối" giữ badge review, shortcut manifest.json, budget play 800 KB (738 KB). Tên tiếng Anh: "Night run" (vừa tab 360px), sửa luôn chuỗi dashboard/roadmap. Session sjp.play.session {day, part, review, lesson, boss, xp}; qua nửa đêm giữ ngày cũ. GAME_START dời 2027-01-01 → 2026-12-31 (ngày ship P1 theo spec A7; nếu không, chơi tối nay hiện +XP mà award() không ghi). Kiểm trình duyệt 360 tối + 1280 sáng: trọn trận, 0 lỗi console. Đề xuất còn lại: comment js/core/app.js:762 và js/core/review.js:6 còn nói tab "Ôn tập"; AGENTS.md §1 chưa có #/play; cân nhắc thêm 'play' vào prefetchViews.
