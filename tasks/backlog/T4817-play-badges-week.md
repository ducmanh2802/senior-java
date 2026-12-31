# T4817 — Trận tối: bộ sưu tập huy hiệu + "tuần này đã chơi N/5 tối"

Status: TODO
Agent: kilo
Owns: `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`
After: T4811

Thuộc dự án "Học như chơi game" (spec `docs/superpowers/specs/2026-12-31-game-learning-design.md` mục 2 G4 + "Thành công trông thế nào", mục 5.1 huy hiệu). Hiện huy hiệu chỉ hiện lúc vừa đạt ở màn tổng kết; người chơi không xem lại được và không thấy mục tiêu tuần.

1. Trên màn chính `#/play`, dưới phần mục tiêu ngày: khối **"Huy hiệu"** hiện đủ 12 huy hiệu từ `App.game.badges()` (`{id, got}`): đã có thì sáng + tên, chưa có thì mờ + gợi ý cách đạt (câu ngắn vi/en, ví dụ "Đạt mục tiêu 7 ngày liền"). Tên dùng lại các khoá `play.b.<id>` đã có trong play.js. Không gọi `markSeen` ở đây (chỉ màn tổng kết mới đánh dấu đã thấy).
2. Dòng **"Tuần này: N/5 tối"**: N = số ngày từ thứ Hai tuần này tới hôm nay có `daily[day].play > 0` (dùng `App.dayKey`, `App.DAY`), mục tiêu 5 tối/tuần theo spec; có thanh tiến độ nhỏ. Tách hàm thuần `weekNights(daily, todayKey) → number` và test trong `scripts/test-play.js` (tuần qua năm mới, Chủ nhật, ngày không chơi).
3. UI: chỉ biến CSS, chạy 360px (lưới huy hiệu tự xuống dòng), sáng/tối, nút/ô có `aria-label` khi chỉ là icon; mọi chuỗi qua `App.i18n.add` vi + en; dữ liệu qua `App.esc`.

Nghiệm thu: `node --check js/views/play.js`; `node scripts/test-play.js`; `node scripts/test-game.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi (play ≤ 800 KB); `node scripts/check-owned.js tasks/T4817-play-badges-week.md` → `check-owned: OK`. Không mở trình duyệt (integrator kiểm UI). KHÔNG commit. Xong: `Status: DONE` + Notes.

## Notes
