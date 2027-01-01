# T4817 — Trận tối: bộ sưu tập huy hiệu + "tuần này đã chơi N/5 tối"

Status: DONE
Agent: claude
Owns: `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`
After: T4811

Thuộc dự án "Học như chơi game" (spec `docs/superpowers/specs/2026-12-31-game-learning-design.md` mục 2 G4 + "Thành công trông thế nào", mục 5.1 huy hiệu). Hiện huy hiệu chỉ hiện lúc vừa đạt ở màn tổng kết; người chơi không xem lại được và không thấy mục tiêu tuần.

1. Trên màn chính `#/play`, dưới phần mục tiêu ngày: khối **"Huy hiệu"** hiện đủ 12 huy hiệu từ `App.game.badges()` (`{id, got}`): đã có thì sáng + tên, chưa có thì mờ + gợi ý cách đạt (câu ngắn vi/en, ví dụ "Đạt mục tiêu 7 ngày liền"). Tên dùng lại các khoá `play.b.<id>` đã có trong play.js. Không gọi `markSeen` ở đây (chỉ màn tổng kết mới đánh dấu đã thấy).
2. Dòng **"Tuần này: N/5 tối"**: N = số ngày từ thứ Hai tuần này tới hôm nay có `daily[day].play > 0` (dùng `App.dayKey`, `App.DAY`), mục tiêu 5 tối/tuần theo spec; có thanh tiến độ nhỏ. Tách hàm thuần `weekNights(daily, todayKey) → number` và test trong `scripts/test-play.js` (tuần qua năm mới, Chủ nhật, ngày không chơi).
3. UI: chỉ biến CSS, chạy 360px (lưới huy hiệu tự xuống dòng), sáng/tối, nút/ô có `aria-label` khi chỉ là icon; mọi chuỗi qua `App.i18n.add` vi + en; dữ liệu qua `App.esc`.

Nghiệm thu: `node --check js/views/play.js`; `node scripts/test-play.js`; `node scripts/test-game.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi (play ≤ 800 KB); `node scripts/check-owned.js tasks/T4817-play-badges-week.md` → `check-owned: OK`. Không mở trình duyệt (integrator kiểm UI). KHÔNG commit. Xong: `Status: DONE` + Notes.

## Notes
- 2027-01-01 Claude: DONE. Màn chính #/play thêm khối "Huy hiệu N/12" (section .pl-bdg, sau thẻ mục tiêu ngày): 12 huy hiệu từ App.game.badges() theo thứ tự IDS; đã có → sáng (nền accent-soft) + tên play.b.<id> + "Đã đạt"; chưa có → icon xám mờ, viền nét đứt + gợi ý cách đạt play.bh.<id> (vi/en), có chữ ẩn "Chưa đạt:" cho trình đọc màn hình (.pl-sr). Không gọi markSeen (chỉ renderEnd đánh dấu). Huy hiệu chương cần PATH: khi pathdata về thì updateBadges() vẽ lại riêng khối này (cùng lúc updateLesson).
- Dòng "Tuần này: N/5 tối" + thanh tiến độ nhỏ (role=progressbar, aria-label) + ghi chú "Mục tiêu 5 tối mỗi tuần, tính từ thứ Hai" ở cuối thẻ mục tiêu ngày (weekHtml). Đủ 5 tối thì thanh đổi màu ok.
- Hàm thuần mới App.play.weekNights(daily, todayKey) → số ngày từ thứ Hai tuần này tới todayKey có daily[day].play > 0; lùi từ 12:00 giờ địa phương bằng App.dayKey/App.DAY (chống lệch DST như game.js); key sai/ngày không có thật (2027-02-30)/daily null → 0. Hằng WEEK_NIGHTS = 5.
- Test mới trong scripts/test-play.js (49 pass): giữa tuần chỉ tính thứ Hai..hôm nay; thứ Hai; Chủ nhật tính đủ 7 ngày; tuần vắt qua năm mới (T2 28/12/2026 .. CN 3/1/2027, CN 27/12 thuộc tuần trước); ngày không chơi (play 0, chỉ có review, null); đầu vào sai; 8 múi giờ (UTC, Asia/Ho_Chi_Minh, America/New_York, America/Los_Angeles, Europe/Berlin, Australia/Lord_Howe, Pacific/Kiritimati, Pacific/Pago_Pago) kể cả tuần đổi giờ DST 14/3, 28/3, 7/11/2027 (đổi process.env.TZ trong test, khôi phục ở finally). Đã kiểm đột biến: bản ngây thơ new Date(key) (nửa đêm UTC) trả sai ở America/* nên test bắt được.
- CSS (chỉ biến, mọi selector .view-play): .pl-week*, .pl-bdg*, .pl-sr; lưới repeat(auto-fill, minmax(min(100%, 200px), 1fr)) → 1 cột ở 360px.
- check-owned.js: "no js/data file owned, nothing to check" (exit 0; bản sao export không có git).
- Phát hiện ngoài phạm vi (chưa sửa): trong chapterHtml (#/play/map) gọi bossTitle(boss.id, liteBugs) nhưng play.js chỉ định nghĩa bugTitle → ReferenceError khi một chương xong ≥ 80% và có boss. Sửa 1 dòng (bossTitle → bugTitle) nên làm ở task riêng.
- 2027-01-01 reviewer (Claude, đối kháng): weekNights đúng mốc thứ Hai/Chủ nhật/qua năm mới/DST (kiểm 12 đột biến). Sửa test: (1) finally dùng delete process.env.TZ nhưng Node giữ múi giờ cuối (Pacific/Pago_Pago) nên mọi test sau chạy sai múi giờ → khôi phục bằng tên múi giờ ban đầu (Intl.DateTimeFormat().resolvedOptions().timeZone) + assert offset; (2) đột biến bỏ kiểm day key vẫn pass vì Date.parse cuộn 30/2 sang 2/3 mà dữ liệu test không có tuần đó → thêm case; (3) đột biến lùi từ nửa đêm địa phương vẫn pass (các múi giờ cũ đổi giờ vào Chủ nhật, ngày cuối tuần) → thêm Asia/Jerusalem (đổi giờ thứ Sáu 26/3/2027) + ngày 26/3; (4) test view: màn chính có dòng "Tuần này" + đủ 12 huy hiệu, không gọi markSeen.
- Sửa luôn lỗi có sẵn nêu ở trên (play.js thuộc task): chapterHtml gọi bossTitle (không tồn tại) → bugTitle. Test view #/play/map (mọi bài known → chương ≥ 80% có boss) bắt được ReferenceError nếu lỗi quay lại.
- Nghiệm thu sau review: node --check OK; test-play 53 passed (cả TZ=America/New_York và TZ=Pacific/Kiritimati); test-game 32 passed; validate OK (cảnh báo search-index.js cũ có sẵn, không liên quan); check-budget OK, play 742 KB / 800 KB; check-owned: "no js/data file owned, nothing to check" (exit 0).
- 2027-01-01 integrator: viết + review đối kháng (workflow Claude), kiểm lại toàn bộ trong bản gộp: node --check, test-play 53/53 (cả TZ=America/New_York), test-game 32, test-sync 26, check-steps OK, validate OK, check-budget OK; predict chạy lại bằng JDK 17 29/29 khớp; UI #/play kiểm trình duyệt 360 tối + 1280 sáng, 0 lỗi console.
Reviewed-by: Claude adversarial review + integrator browser QA
