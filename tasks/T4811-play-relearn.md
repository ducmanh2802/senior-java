# T4811 — Trận tối: nút "Học lại theo thẻ" chơi lại phần 2 cho bài đó

Status: DONE
Agent: claude
Owns: `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`
After: T4801

Spec `docs/superpowers/specs/2026-12-31-game-learning-design.md` mục 5.2 Phần 1: khi người chơi trả lời 0/2 câu của một bài ôn, nút **"Học lại theo thẻ"** phải mở lại **màn thẻ của phần 2 cho chính bài đó** (dùng lại máy thẻ của phần 2 trong `js/views/play.js`: splitCards, assignChecks, tim/combo), **không** cộng `XP.newLesson` (+20) vì bài đã có progress; cuối màn vẫn `App.game.setStatus(lessonId, 'known')`. Hiện nút này chỉ mở `#/learn/<id>`.

- Sau khi học lại xong, quay về đúng chỗ của phần 1 (bài ôn tiếp theo hoặc màn tổng kết phần 1), không đổi `session.part`.
- XP thẻ/câu khi học lại: theo luật chống cày của spec A2 (chỉ trả khi trạng thái thật sự đổi); ghi rõ lựa chọn vào Notes.
- Thêm test thuần vào `scripts/test-play.js` cho phần logic tách được (ví dụ hàm quyết định XP khi học lại).

Nghiệm thu: `node --check js/views/play.js`; `node scripts/test-play.js`; `node scripts/test-game.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi; `node scripts/check-owned.js tasks/T4811-play-relearn.md` → `check-owned: OK`. Không mở trình duyệt.

## Notes
- 2026-12-31 integrator: After đổi T4802 → T4801 (chuỗi play.js: T4802 → T4801 → T4811 → T4817).
- 2027-01-01 Claude: DONE. Nút "Học lại theo thẻ" (phần 1, bài 0/2) không còn mở #/learn mà chạy lại máy thẻ phần 2 (runLesson với ctx.rl) ngay trong phần 1: splitCards/assignChecks/deck, tim, combo như phần 2. Trạng thái học lại lưu ở ses.review.rl[id] (cùng field với ses.lesson, done = 1 khi xong), ses.review.on = bài đang học lại (reload/Esc rồi "Chơi tiếp" mở lại đúng thẻ). Xong hoặc bấm "Quay lại ôn nhanh" → step(): bài ôn tiếp theo hoặc màn tổng kết phần 1; session.part giữ 1, ses.lesson không bị đụng. Bài đã học lại hiện badge "✓ Đã học lại" thay cho nút (mỗi bài một lần). Phím R ở màn kết quả.
- XP khi học lại (A2, chọn): không +XP.newLesson, không +XP.noHeart (levelEnd thêm cờ relearn); đọc thẻ 0 XP (đã đọc khi học lần đầu); câu trả lời đúng trả phần XP như phần 2 (XP.cardQ × combo) nhưng qua hàm thuần relearnGain: chỉ trả khi bài chưa known (hoặc known mà đến hạn, tức trạng thái còn đổi), và tổng XP học lại ≤ XP.reviewQ × số câu đã hỏi lúc ôn − XP ôn đã trả (= 10 với 0/2). Lý do: cố tình trả lời sai lúc ôn rồi học lại không bao giờ được nhiều XP hơn ôn đúng 2/2. Cuối màn: levelEnd → App.game.setStatus(id, 'known') nếu trạng thái thật sự đổi (bài đã known và chưa đến hạn do học ở tab khác thì không ghi SRS lần hai). Tổng kết phần 1 cộng cả XP học lại.
- Hàm mới/sửa (App.play): relearnGain(o, XP); levelEnd(o, XP) nhận o.relearn. Test mới trong scripts/test-play.js (44 pass): levelEnd relearn, relearnGain (cap, sai, known nơi khác, known đến hạn), và duyệt mọi 16 kiểu trả lời của bài 4 câu có combo → XP học lại ≤ 10. Ngoài ra chạy smoke test tạm với DOM giả (.tmp, không ship): ôn 0/2 → học lại → Esc → chơi tiếp → hết thẻ → +10 XP, status known, quay về tổng kết phần 1, part vẫn 1.
- CSS: .view-play .pl-rv-re (nút + ghi chú tự xuống dòng ở 360px). i18n vi+en: play.rv.relearnHint/relearnTag/relearned/relearnDone/relearnBack.
- check-owned.js: "no js/data file owned, nothing to check" (exit 0; bản sao export không có git).
- 2027-01-01 reviewer (Claude, đối kháng; DOM giả + đột biến): (1) màn học lại không có lối ra giữa chừng: Esc rồi "Chơi tiếp" luôn ép vào lại tới khi hết thẻ (trái tinh thần "nút tuỳ chọn", A1). Sửa: nút "↩ Quay lại ôn nhanh" (data-act="ls-quit", .pl-rl-quit) dưới mỗi thẻ/câu của màn học lại → RL.back(): R.on = '', rl[id] giữ nguyên (cả trần XP), nút "Học lại theo thẻ" ở tổng kết phần 1 mở lại đúng chỗ; act riêng nên Enter (bấm ls-go/ls-flip/ls-back) không bấm nhầm.
- (2) Test cũ chỉ kiểm hàm thuần: bỏ relearnGain trong pick, trả XP đọc thẻ, bỏ cờ relearn ở finish, lưu vào ses.lesson, không mở lại khi reload… đều vẫn 49 pass. Thêm 3 test view (DOM giả, lessons-collections thật, shuffle giữ thứ tự) trong scripts/test-play.js: 0/2 → phím R → đọc thẻ 0 XP → reload giữa chừng không trả lại câu đã trả → trọn màn đúng 10 XP (= ôn sạch 2/2), bonus {n:0,h:0}, known, Enter quay về bài ôn kế tiếp, part vẫn 1, ses.lesson rỗng; bỏ giữa chừng (ls-quit) rồi mở lại từ tổng kết; bài đã known ở tab khác → 0 XP, không ghi SRS lần hai; dòng XP tổng kết phần 1 cộng XP học lại. 12 đột biến của view đều bị bắt.
- Còn nghi (không sửa): bài hết hạn (ôn ở tab khác) đúng lúc trả lời 0/2 thì grade không ghi SRS và không trả XP, nhưng học lại vẫn trả tới 10 XP và đặt known (cùng luật levelEnd của phần 2; cần race 2 tab). Khi phần 2 render dạng câu 5.5 (LESSON_STEPS), hàm playCards trong test view cần biết bấm các dạng đó.
- 2027-01-01 integrator: viết + review đối kháng (workflow Claude), kiểm lại toàn bộ trong bản gộp: node --check, test-play 53/53 (cả TZ=America/New_York), test-game 32, test-sync 26, check-steps OK, validate OK, check-budget OK; predict chạy lại bằng JDK 17 29/29 khớp; UI #/play kiểm trình duyệt 360 tối + 1280 sáng, 0 lỗi console.
Reviewed-by: Claude adversarial review + integrator browser QA
