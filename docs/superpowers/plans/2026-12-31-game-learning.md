# Học như chơi game — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm lõi game (XP, cấp, mục tiêu ngày, chuỗi ngày + thẻ đóng băng, huy hiệu, sao), chế độ "Trận tối" trên điện thoại, "Màn code" có sao/boss/bản đồ trên máy tính, và khung "màn chơi thật" để kilo viết dần.

**Architecture:** Lõi `js/core/game.js` (eager, ≤ 12 KB) chỉ suy ra từ `store.data.daily`/`progress`/`game.stars`; view mới `play` (`#/play`, `#/play/map`) đọc lõi qua `App.game`; learn/bugs/clean/dashboard/roadmap/account/speak chỉ gọi API lõi. Đồng bộ dùng luật merge sẵn có cho `daily`, thêm luật cho `game.stars` và `daily.note`.

**Tech Stack:** HTML/CSS/JS thuần ES2020, classic `<script>`, không build, chạy được qua `file://`. Test logic bằng Node (`scripts/browser-shim.js`, `vm`).

**Spec:** `docs/superpowers/specs/2026-12-31-game-learning-design.md` (đọc kèm; plan này không lặp lại lý do).

## Global Constraints

- AGENTS.md §2: không framework, không ES modules, không `fetch()` file local; chạy được trên `file://` (đồng bộ tắt).
- Không thêm byte nào vào `js/data/index-light.js`. Budget: eager ≤ 420 KB, `play` ≤ 800 KB, `play/map` ≤ 1200 KB, `learn` ≤ 1024 KB (`node scripts/check-budget.js`).
- `game.js` ≤ 12 KB, không chứa chuỗi hiển thị (chuỗi nằm trong view, `App.i18n.add` vi + en).
- `daily[day]` chỉ chứa số. Bộ đếm mới: `xp`, `goal`, `freeze`, `gr`, `gk`, `ga`, `play`, `qclean`.
- AI chỉ chạy khi người dùng bấm nút; không ảnh hưởng XP.
- CSS mỗi view bắt đầu bằng `.view-play` (…), chỉ dùng biến màu; chạy 360px, sáng/tối; có `<kbd>` cho phím tắt; nút có text hoặc `aria-label`.
- Trắc nghiệm trong game: `App.shuffle` + ánh xạ lại chỉ số, trừ `App.quizKeepOrder(q)`.
- Giá trị cố định từ spec: mục tiêu mặc định 100 XP (chọn 50/100/150/200); cấp n cần `50·n·(n+1)` XP; XP ngoài game `min(60, …)`; backfill trước `GAME_START` `min(150, …)`; thẻ đóng băng 1 thẻ / 7 ngày đạt mục tiêu liên tiếp, tối đa 2, tự dùng tối đa 2 ngày liền; ★★★ = `max(8, round(minutes × 0.6 / số bài tập))` phút; đường dán kết quả offline chỉ ★; ôn nhanh tối đa 4 bài, 3 track; chương con 5–8 bài; boss sáng khi chương xong ≥ 80%; bug "rải khắp" = xuất hiện ở > 5 chặng.
- Commit qua `scripts/integrator-commit.sh` (path=source cho js/css), làm trong bản export `D:/tmp-claude/grepo`, không sửa trực tiếp worktree dùng chung.

## Review Focus

1. **Chạy trên `file://` / chưa đăng nhập** — game vẫn chạy đủ, thẻ đóng băng tự dùng ngay (không chờ đồng bộ). Test: Task 1 `freeze applies when sync disabled`.
2. **Người dùng cũ mở lần đầu sau khi ra mắt** — chuỗi không về 0, cấp suy từ lịch sử, không bắn hàng loạt huy hiệu. Test: Task 1 `backfill keeps streak`, `first run marks badges seen`.
3. **File track không tải được / offline giữa trận** — trận tối không treo; phần đó hiện thông báo và cho bỏ qua. Test: Task 6/7 bước kiểm tra trình duyệt với group giả lỗi (`App.need` trả về mà `window.LESSONS` không có track).
4. **Bài có ít câu kiểm tra hoặc câu giữ thứ tự** — bài 2 câu, câu `quizKeepOrder` không bị trộn, thẻ không có câu vẫn có thao tác nhớ lại. Test: Task 7 `assignChecks` trong `scripts/test-play.js`.
5. **Hai máy trước khi đồng bộ** — chưa đồng bộ xong thì không tự dùng thẻ đóng băng; sao đồng bộ lấy sao cao hơn. Test: Task 1 `freeze deferred until synced`, Task 2 `game.stars merge keeps best`.

---

### Task 1 (T4791): Lõi `App.game` — XP, cấp, mục tiêu, chuỗi, thẻ đóng băng, backfill, huy hiệu, sao

**Files:**
- Create: `js/core/game.js`
- Create: `scripts/test-game.js`
- Modify: `index.html` (thêm `<script src="js/core/game.js"></script>` ngay sau `js/core/review.js`)
- Modify: `scripts/browser-shim.js` (require game.js sau auth.js; localStorage in-memory nếu cần cho test)

**Interfaces — Produces** (`window.App.game`):
- `GAME_START: string` ('YYYY-MM-DD', ngày ship P1); `XP = {card:2, cardQ:5, reviewQ:5, newLesson:20, boss:20, star:15, chapterBoss:40, chapterBossStar:10, goal:20, noHeart:15}`; `OUTSIDE_CAP = 60`; `BACKFILL_CAP = 150`.
- `dayXp(key: string) → number`; `xp() → number`; `xpToday() → number`.
- `level(xp?: number) → {level, into, need}` (`into` = XP đã có trong cấp hiện tại, `need` = XP của cả cấp).
- `award(n: number) → void` — `store.log('xp', n)` rồi `checkGoal()`.
- `checkGoal() → boolean` — nếu chưa `daily[today].goal` và `dayXp(today) ≥ goal()` thì ghi `goal = 1`, `log('xp', XP.goal)`; có cờ chống đệ quy; game.js móc vào `App.store.save` như review.js:60 để gọi hàm này sau mỗi lần lưu.
- `goal() → number`; `setGoal(n: 50|100|150|200)` (lưu `prefs.gameGoal`).
- `isGoalDay(key) → boolean`; `streak() → number`; `freezes() → number`; `maybeApplyFreeze() → number` (số ngày vừa đóng băng).
- `setStatus(id, s)` — gọi `App.store.setStatus` rồi `log('gr')` (+`log('gk')` nếu known). `noteAlgo()` — `log('ga')`. Dùng cho mọi `setStatus`/`log('algo')` do game gây ra.
- `badges() → [{id, got}]` với id: `first-play, streak-3, streak-7, streak-30, lessons-10, lessons-50, lessons-100, clean-queue, stars3-10, boss-1, chapter-1, track-1`; `newBadges() → string[]`; `markSeen(ids)` (localStorage `sjp.game.seen`); lần đầu chạy (chưa có key) đánh dấu mọi huy hiệu đang đạt là đã thấy và trả `firstRun() → {level, xp} | null` một lần.
- `stars(id) → {s, ms, at, self?} | null`; `setStars(id, s, ms, self?) → number` (số sao mới; ghi khi `s` lớn hơn hoặc bằng mà `ms` nhỏ hơn).

**Công thức (spec 5.1):**
- Sau `GAME_START`: `dayXp = daily.xp + min(60, 2·max(0,known−gk) + max(0,review−gr) + 10·quiz + 15·mock + 10·max(0,algo−ga))`.
- Trước `GAME_START`: `dayXp = min(150, 2·known + review + 10·quiz + 15·mock + 10·algo)`; `isGoalDay` = có `review/known/quiz/mock/algo > 0` hoặc `minutes ≥ 10`.
- Sau `GAME_START`: `isGoalDay` = `daily.goal === 1`.
- `streak`: đếm lùi từ hôm nay (hôm nay chưa đạt thì từ hôm qua), ngày tính khi `isGoalDay || freeze === 1`.
- `freezes`: duyệt các ngày từ ngày sớm nhất trong `daily` tới hôm qua, theo thứ tự: ngày đạt → `run++`, mỗi khi `run % 7 === 0` thì `cards = min(2, cards+1)`; ngày `freeze` → `cards = max(0, cards−1)`, giữ `run`; ngày bỏ lỡ → `run = 0`.
- `maybeApplyFreeze`: chỉ chạy khi `!App.auth || !App.auth.enabled || !App.auth.user` hoặc (`App.sync.status === 'idle'` và `App.sync.lastSyncAt ≥` thời điểm nạp trang). Lấy chuỗi ngày bỏ lỡ liền nhau kết thúc ở hôm qua (bỏ lỡ = không đạt, không freeze); nếu dài 1–2 ngày, ngày ngay trước đó là ngày đạt, và `freezes() ≥` số ngày đó → ghi `freeze = 1` từng ngày.

- [ ] **Step 1: Viết test `scripts/test-game.js`** (kiểu `test(name, fn)` như test-sync.js; đặt `App.store.data.daily` trực tiếp; cố định "hôm nay" bằng cách cho game.js đọc thời gian qua `App.game._now = () => ts` khi test):
  - `level`: `level(0)` → `{level:0, into:0, need:100}`; `level(100).level === 1`; `level(1500).level === 5`; `level(5499).level === 9`; `level(5500).level === 10`.
  - `outside xp`: ngày sau start `{review:10, known:5, quiz:1, algo:2, gr:4, gk:2, ga:1}` → `dayXp === 32`; thêm `xp: 50` → 82; `{review:500}` → 60.
  - `backfill keeps streak`: 5 ngày trước start mỗi ngày `{minutes: 12}` + hôm nay trống → `streak() === 5`; ngày trước start `{review:200}` → `dayXp === 150`.
  - `goal once`: goal 100, `award(90)` → chưa goal; `award(20)` → `daily[today].goal === 1`, `xpToday() === 130`; `award(5)` → vẫn 135 (không cộng goal lần 2).
  - `freeze cap`: 28 ngày đạt liền (sau start) → `freezes() === 2`; 7 ngày đạt rồi 1 ngày `freeze` → `freezes() === 0`.
  - `freeze applies when sync disabled`: 7 ngày đạt, hôm qua bỏ lỡ, `App.auth.enabled === false` → `maybeApplyFreeze() === 1`, `streak() === 8`.
  - `freeze deferred until synced`: như trên nhưng `App.auth = {enabled:true, user:{}}`, `App.sync = {status:'syncing'}` → `maybeApplyFreeze() === 0`, không có key `freeze`.
  - `no freeze for 3 missed days`: 14 ngày đạt, bỏ lỡ 3 ngày → `maybeApplyFreeze() === 0`.
  - `stars keep best`: `setStars('lesson-a-001#1', 1, 900000)` → 1; `setStars(same, 3, 500000)` → 2; `setStars(same, 2, 100)` → 0 và `stars(same).s === 3`; `setStars(same, 3, 400000)` → 0 và `stars(same).ms === 400000`.
  - `game setStatus counts`: `App.game.setStatus('x', 'known')` → `daily[today].gr === 1 && gk === 1`, `review`/`known` cũng tăng 1, `dayXp` không đổi phần ngoài game.
  - `first run marks badges seen`: dữ liệu có 12 bài học trong `progress` → `firstRun()` trả object một lần, `newBadges()` rỗng; thêm điều kiện mới → `newBadges()` chứa id mới.

- [ ] **Step 2: Chạy test, xác nhận FAIL** — `node scripts/test-game.js` → báo lỗi vì chưa có `js/core/game.js`.
- [ ] **Step 3: Viết `js/core/game.js`** theo Interfaces + công thức (IIFE, `'use strict'`, không chuỗi hiển thị, `App.game._now` mặc định `Date.now`). Thêm thẻ script vào index.html; cập nhật browser-shim.
- [ ] **Step 4: Chạy test, xác nhận PASS** — `node scripts/test-game.js` → mọi dòng `✔`, exit 0. `node --check js/core/game.js`. `wc -c js/core/game.js` ≤ 8192.
- [ ] **Step 5: Kiểm tra chung** — `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` → eager ≤ 410 KB.
- [ ] **Step 6: Commit** (integrator-commit, path=source: game.js, test-game.js, index.html, browser-shim.js; thêm `node scripts/test-game.js` vào `.github/workflows/ci.yml` cạnh test-sync nếu có bước test).

### Task 2 (T4792): Đồng bộ `game.stars` + giữ `daily.note`

**Files:** Modify `js/core/auth.js` (`merge()`, khoảng dòng 97-184), `js/core/app.js` (`normalize()` dòng 37-44: bảo đảm `data.game` là object có `stars` object), `scripts/test-sync.js`.

**Interfaces — Produces:** `merge(local, remote).game.stars[id]` = bản có `s` lớn hơn, bằng thì `ms` nhỏ hơn; `merge(...).daily[d].note` = chuỗi không rỗng (ưu tiên local).

- [ ] **Step 1: Test trong test-sync.js:**
  - `game.stars merge keeps best`: local `{game:{stars:{a:{s:1,ms:9},b:{s:3,ms:50}}}}`, remote `{game:{stars:{a:{s:2,ms:99},b:{s:3,ms:40},c:{s:1,ms:1}}}}` → a.s 2, b.ms 40, c có mặt; đổi thứ tự hai bên cho cùng kết quả.
  - `daily note string survives`: local `{daily:{'2026-12-30':{note:'abc', review:2}}}`, remote `{daily:{'2026-12-30':{review:5}}}` → `note === 'abc'`, `review === 5`; remote có note, local không → giữ note remote.
- [ ] **Step 2:** `node scripts/test-sync.js` → 2 test mới FAIL.
- [ ] **Step 3:** Sửa merge + normalize.
- [ ] **Step 4:** `node scripts/test-sync.js` → PASS toàn bộ (kể cả test cũ); `node scripts/test-game.js` PASS.
- [ ] **Step 5:** Commit.

### Task 3 (T4793): Sửa lỗi kẹt hàng ôn + một con số streak

**Files:** Modify `js/views/learn.js:463-470`, `js/views/bugs.js:~222`, `js/views/roadmap.js:~292, ~312`, `js/views/account.js:~361`, `js/views/speak.js:~318`, `js/views/dashboard.js:~1048` (chỉ chỗ hiển thị streak).

**Interfaces — Consumes:** `App.game.streak()`, `App.game.noteAlgo()`, `App.store.isDue(id)`.

- [ ] **Step 1:** learn.js `ranTests`: khi `allPassed` → nếu `getStatus(exId) !== 'known' || App.store.isDue(exId)` thì `setStatus(exId,'known')` + `log('algo')`. bugs.js tương tự cho `b.id`.
- [ ] **Step 2:** 4 nơi hiển thị streak đổi sang `App.game ? App.game.streak() : App.store.streak()`; gọi `App.game.maybeApplyFreeze()` một lần khi dashboard render.
- [ ] **Step 3:** roadmap thêm dòng "N bài học đến hạn → Trận tối" (`App.dueItems({kinds:['lesson']}).length`, link `#/play`, ẩn khi 0); không sửa memo `kinds:['question','algo']`.
- [ ] **Step 4: Kiểm tra** — `node --check` từng file; `node scripts/validate.js` OK; trình duyệt (`file://…/index.html#/learn/<id>`, `#/roadmap`, `#/account`): streak hiện cùng một số ở 4 nơi; giải lại một bài tập đang đến hạn → biến khỏi `#/review`.
- [ ] **Step 5:** Commit.

### Task 4 (T4794): `nextLesson` + thẻ "Hôm nay" trên dashboard

**Files:** Modify `js/core/game.js` (thêm `nextLesson`), `scripts/test-game.js`, `js/views/dashboard.js` (thẻ Hôm nay ~746-1000, `GOAL_MIN` dòng ~297, `missionDone` dòng 39/182, next lesson ~341-349), `js/views/learn.js` (TOC "Học tiếp" ~213).

**Interfaces — Produces:** `App.game.nextLesson(opts?: {track?: string}) → {lesson: liteRow, provisional: boolean} | null`. "Chưa học" = id không có trong `progress`. Thứ tự ưu tiên: `opts.track || prefs.playTrack` → `store.data.assess.plan` (đọc cấu trúc tại dashboard.js:752) → chặng PATH đầu tiên còn bài chưa học → thứ tự `App.lite('lessons')`. `provisional = !window.PATH`.

- [ ] **Step 1: Test** (test-game.js, giả `App.lite` trả 4 dòng hai track, `window.PATH` một chặng): track ghim → bài chưa học đầu tiên của track đó; không ghim, có PATH → bài đầu tiên chưa học của chặng; không PATH → theo thứ tự lite, `provisional === true`; mọi bài đã có progress → `null`.
- [ ] **Step 2:** FAIL → **Step 3:** cài đặt → **Step 4:** PASS.
- [ ] **Step 5:** Dashboard: đầu thẻ Hôm nay = thanh `xpToday()/goal()` + 🔥 `streak()` + `Lv level().level`; dòng đầu "Trận tối" (trạng thái đọc `localStorage['sjp.play.session']` của hôm nay: chưa chơi / đang dở / xong; kèm số bài học đến hạn), link `#/play`; dòng này chỉ hiện khi `play` có trong `DATA_MANIFEST.views` (Task 5), để P1 chạy độc lập không có nút "Bắt đầu" trỏ vào route chưa có; bỏ `GOAL_MIN`; `missionDone` đổi thành "Đạt mục tiêu hôm nay! 🔥 Chuỗi {n} ngày" (vi) / "Daily goal reached! 🔥 {n}-day streak" (en), hiện khi `daily[today].goal === 1`; "bài tiếp theo" dùng `nextLesson()` (nếu `provisional` thì `App.need(['pathdata'])` rồi render lại; dashboard đã nạp pathdata). Thẻ chào lần đầu từ `firstRun()`.
- [ ] **Step 6:** learn.js TOC "Học tiếp" dùng `nextLesson()`, sau render `App.need(['pathdata'])` rồi cập nhật nút.
- [ ] **Step 7: Kiểm tra** — validate OK, check-budget OK (dashboard tổng ≤ 1500 KB, learn ≤ 1024 KB); trình duyệt 360px + desktop, sáng/tối.
- [ ] **Step 8:** Commit.

### Task 5 (T4795): View `play` — khung, route, điều hướng, màn hình chính

**Files:** Create `js/views/play.js`, `css/views/play.css`. Modify `js/core/data-manifest.js` (`views` + `routes.play: ['index']`, `routes['play/map']`: xem Task 11 — để trống ở task này), `scripts/check-budget.js` (`play: 800*1024`), `index.html` (nav nhóm Học: `<a href="#/play" data-route="play">`; tab điện thoại "Ôn tập" → "Trận tối" `href="#/play"`, giữ `<span data-badge="review">`), `js/core/i18n.js` (`nav.play`, `navd.play` vi/en), `manifest.json` (shortcut "Trận tối" → `/#/play`).

**Interfaces — Produces** (nội bộ play.js, dùng ở Task 6–8, 11, 12):
- `session = {day, part: 0|1|2|3|4, review: {...}, lesson: {...}, boss: {...}, xp}` lưu `localStorage['sjp.play.session']`; ngày khác thì bắt đầu mới.
- Hàm `renderHome(root)`, `startPart(n)`, `loadTrack(track) → Promise<boolean>` (true khi `window.LESSONS` có bài của track sau `App.need(['l:lessons-'+track+'.js'])`), `quizItem(q) → {q, options, answer}` (trộn trừ `App.quizKeepOrder`).
- Route: `#/play` → home; `#/play/map[/track]` → Task 11 (tạm: thông báo "sắp có").

- [ ] **Step 1:** Màn hình chính theo mockup spec 5.2: XP hôm nay/mục tiêu, 🔥, Lv, "Đang học: <track> ▾" (select các track; lưu `prefs.playTrack`, "Tự động" = xoá), 3 dòng phần (số bài đến hạn từ `App.dueItems({kinds:['lesson']})`, bài mới từ `nextLesson`, boss), nút Bắt đầu / Chơi tiếp, chọn mục tiêu ngày (50/100/150/200 → `setGoal`), nút "⏰ Nhắc" (chọn giờ, tải `.ics`: `BEGIN:VCALENDAR…RRULE:FREQ=DAILY…BEGIN:VALARM…`, URL `location.origin + '/#/play'` chỉ khi http/https).
- [ ] **Step 2:** Sau render: `App.need(['pathdata'])` → tính lại bài mới; `App.game.maybeApplyFreeze()`.
- [ ] **Step 3: Kiểm tra** — `node --check`; validate OK (view có trong manifest, check-budget không báo thiếu file); `node scripts/check-budget.js` play ≤ 800 KB; trình duyệt: `#/play` ở 360px (tab "Trận tối" có badge), desktop, sáng/tối; tải file .ics mở được bằng lịch.
- [ ] **Step 4:** Commit.

### Task 6 (T4796): Trận tối phần 1 — Ôn nhanh

**Files:** Modify `js/views/play.js`, `css/views/play.css`; Create `scripts/test-play.js` (test hàm thuần của play.js — play.js export hàm thuần qua `App.play = {pickReview, gradeReview, assignChecks, splitCards}` để test).

**Interfaces — Produces:** `pickReview(due: item[], maxLessons=4, maxTracks=3) → item[]`; `gradeReview(correct: 0|1|2) → 'unknown'|'review'|'known'`; chọn 2 câu kiểm tra xoay vòng theo `progress[id].n`.

- [ ] **Step 1: Test** (`scripts/test-play.js`, nạp play.js trong vm với `App.registerView` giả): `pickReview` 6 bài 4 track → 4 bài, ≤ 3 track, quá hạn lâu nhất trước; `gradeReview(2)==='known'`, `(1)==='review'`, `(0)==='unknown'`.
- [ ] **Step 2:** FAIL → **Step 3:** cài đặt UI phần 1 (spec 5.2 Phần 1: 2 câu/bài, trộn, `App.game.setStatus(lessonId, grade)`, `App.game.award(5 × số câu đúng)`, 0/2 → nút "Học lại theo thẻ"; không có bài đến hạn → "Hàng ôn trống 🎉" + `log('qclean')`; bài tập code đến hạn → một dòng dẫn `#/learn/<id>`; file track lỗi → "Không tải được bài <track>, bỏ qua" và đi tiếp) → **Step 4:** PASS.
- [ ] **Step 5: Kiểm tra trình duyệt** với dữ liệu đến hạn giả (đặt `progress[...].due` quá khứ qua console), cả trường hợp track lỗi (gọi với track không tồn tại).
- [ ] **Step 6:** Commit.

### Task 7 (T4797): Trận tối phần 2 — Màn mới theo thẻ

**Files:** Modify `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`.

**Interfaces — Produces:** `splitCards(body: string) → [{heading: string, md: string}]` (tách `/^### /m`; đoạn trước `###` đầu → `heading: ''` nếu không rỗng; bỏ phần từ `### 📚 Tìm hiểu sâu hơn` trở đi ra thẻ phụ `extra: true`); `assignChecks(cards, checks) → {byCard: {[cardIdx]: checkIdx[]}, tail: checkIdx[]}` (độ khớp = số từ ≥ 4 ký tự chung, so không dấu; mỗi câu vào thẻ khớp nhất có điểm > 0, mỗi thẻ tối đa 1 câu; còn lại vào `tail`; xác định).

- [ ] **Step 1: Test:** body 3 mục + intro → 4 thẻ, intro `heading ''`; body không intro → 3 thẻ; body có `### 📚 Tìm hiểu sâu hơn` → thẻ cuối `extra:true`; `assignChecks` với câu chứa từ "transaction" gán đúng thẻ có "Transaction"; câu không khớp vào `tail`; chạy 2 lần cùng kết quả; câu `quizKeepOrder` không bị trộn (test `quizItem`).
- [ ] **Step 2:** FAIL → **Step 3:** UI (spec 5.2 Phần 2: thẻ + thao tác nhớ lại, "Lật", "Nắm rồi/Đọc lại", tim/combo (×1, ×1.5 từ 3, ×2 từ 5), hết tim vẫn học, `+XP.card`, `+XP.cardQ × combo`, cuối màn `App.game.setStatus(lessonId,'known')` + `XP.newLesson` (chỉ khi bài chưa có progress lúc bắt đầu) + `XP.noHeart` nếu còn đủ tim; tổng kết câu sai + `explain`; phím 1–4, Space/Enter, R) → **Step 4:** PASS.
- [ ] **Step 5: Kiểm tra trình duyệt** 360px: thẻ có bảng rộng và `~~~flow` cuộn ngang được; sáng/tối.
- [ ] **Step 6:** Commit.

### Task 8 (T4798): Trận tối phần 3 — Boss phỏng vấn + tổng kết

**Files:** Modify `js/views/play.js`, `css/views/play.css`.

- [ ] **Step 1:** Boss (spec 5.2 Phần 3): câu = id đầu tiên trong `l.related` mà `App.kindOf(id)==='question'`, ưu tiên chưa known; nạp `App.needTopics([topic])` khi vào phần 3 (sớm hơn nếu `navigator.connection.effectiveType==='4g'` và không `saveData`); sau await kiểm `App.hasTopics([topic])`; không có → phương án "Liên hệ phỏng vấn". Mic `App.speech` (ẩn nếu `!supported`), "Trả lời trong đầu", hiện `**Tóm tắt:**`, tự chấm 1–5 → `App.game.setStatus(qid, ≥4 known / 3 review / unknown)`; `XP.boss` một lần/câu/ngày (đánh dấu trong session); nút "Chấm bằng AI" theo AGENTS.md §9.
- [ ] **Step 2:** Tổng kết trận: XP phiên, cấp (thanh tiến độ), streak, `newBadges()` (hiệu ứng nhẹ, `prefers-reduced-motion`), `markSeen`; `log('play')`; nạp sẵn file track của `nextLesson()` ngày mai khi rảnh (bỏ qua nếu `saveData`).
- [ ] **Step 3: Kiểm tra trình duyệt:** trọn một trận trên 360px; boss khi topic lỗi (đổi topic giả) dùng phương án dự phòng; validate, check-budget OK.
- [ ] **Step 4:** Commit.

### Task 9 (T4799): Màn code — sao, đồng hồ, chơi lại trong `#/learn/<id>`

**Files:** Modify `js/views/learn.js` (bài tập ~360-470, gợi ý ~552-557, lời giải ~559-566, offline ~456-461, TOC ~204-271), `css/views/learn.css`.

**Interfaces — Consumes:** `App.game.setStars`, `App.game.stars`, `App.game.award`, `App.game.XP.star`, `App.game.noteAlgo`.

- [ ] **Step 1:** Mỗi bài tập: đồng hồ bắt đầu ở phím gõ đầu tiên trong editor, nút tạm dừng (`paused` → mất ★★★ lần này); mục tiêu `max(8, round(l.minutes*0.6/l.exercises.length))` phút; cờ `hintUsed`, `solutionShown`.
- [ ] **Step 2:** Qua test (server): `s = 1 + (!hintUsed && !solutionShown ? 1 : 0) + (s===2 && !paused && ms ≤ target ? 1 : 0)`; đường offline: `s = 1, self = 1`. `n = setStars(exId, s, ms, self)`; `award(n × XP.star)`; hiện sao (☆/★) trên thanh bài tập.
- [ ] **Step 3:** Nút "Chơi lại màn": editor = `starter`, reset đồng hồ/cờ; khi bài tập đang đến hạn (`App.store.isDue(exId)`), editor mở bằng starter thay vì nháp cũ.
- [ ] **Step 4:** TOC `#/learn`: tổng sao mỗi bài (`★ x/3·số bài tập`).
- [ ] **Step 5: Kiểm tra trình duyệt** (chạy test qua đường offline dán `PASS a\nRESULT 1/1` → chỉ ★); validate, check-budget learn ≤ 1024 KB.
- [ ] **Step 6:** Commit.

### Task 10 (T4800): Màn code cho boss — sao/đồng hồ ở `#/bugs/<id>` và `#/clean/<id>`

**Files:** Modify `js/views/bugs.js`, `js/views/clean.js` (+ css view tương ứng nếu cần).

- [ ] **Step 1:** Đồng hồ (mục tiêu = `minutes` của bài), cờ gợi ý/lời giải, công thức sao như Task 9, offline chỉ ★; `n = setStars(id, …)`; XP: lần đầu qua (`stars(id)` trước đó null) `XP.chapterBoss`, cộng `n × XP.chapterBossStar`. Tham số route `?boss` không cần — mọi lần giải đều tính sao.
- [ ] **Step 2: Kiểm tra trình duyệt** `#/bugs/bug-001`, `#/clean/clean-001`; validate OK.
- [ ] **Step 3:** Commit.

### Task 11 (T4801): Bản đồ track `#/play/map`

**Files:** Modify `js/views/play.js`, `css/views/play.css`, `scripts/test-play.js`, `js/core/data-manifest.js` (`needsFor`: `play/map` → `['index','pathdata','related']`), `scripts/check-budget.js` (`'play/map': 1200*1024`).

**Interfaces — Produces:** `chapters(lite, PATH) → [{id, title, track, stage, lessons: id[], locked: bool}]` (chặng > 8 bài cắt thành nhóm 5–8 bài đều nhau theo thứ tự trong chặng; bài ngoài lộ trình → chương theo track cắt 5–8); `chapterState(ch, progress, cur) → 'done'|'current'|'ready'|'locked'`; `pickBoss(ch, RELATED, liteBugs, hubSet) → {kind:'bug'|'clean', id} | null` (spec 5.3: RELATED xếp theo số bài trỏ tới, bỏ hub; rồi bug có topic related = track; rồi kata nếu track patterns; rồi null); `hubs(RELATED, PATH) → Set` (bug xuất hiện ở > 5 chặng).

- [ ] **Step 1: Test:** chặng 45 bài → 6 chương (mỗi chương 7–8 bài, tổng 45); chặng 8 bài → 1 chương; bài ngoài lộ trình 11 bài một track → 2 chương; `pickBoss` bỏ bug hub; chương không có ứng viên → null; `chapterState` done khi mọi bài có progress, locked kế thừa `requires` chưa xong của chặng.
- [ ] **Step 2:** FAIL → **Step 3:** UI bản đồ (spec 5.3: con đường dọc, chương = khối, ô bài ●/◐/○ + tổng sao, boss sáng khi ≥ 80%, khoá mềm, link `#/learn/<id>`, boss → `#/bugs/<id>` / `#/clean/<id>`; track patterns `App.need(['clean'])`; 2 cột khi rộng) → **Step 4:** PASS.
- [ ] **Step 5: Kiểm tra** check-budget `play/map` ≤ 1200 KB; trình duyệt 360px/desktop; link "Bản đồ" từ màn hình chính `#/play`.
- [ ] **Step 6:** Commit.

### Task 12 (T4802): Màn chơi thật — schema steps, validator, renderer

**Files:** Create `scripts/check-steps.js`, `js/data/steps-core.js` (2 step mẫu, đúng schema, cho 1 bài core có thật). Modify `scripts/validate.js` (gọi check-steps như check-aws.js), `js/core/data-manifest.js` (group `steps` + `st:<file>` sinh tự động như `l:`), `js/views/play.js` (render 4 type ở phần 2), `scripts/test-play.js`, `AGENTS.md` (mục mới "19. Màn chơi thật: window.LESSON_STEPS" — schema + luật, bản ngắn từ spec 5.5), `scripts/check-owned.js` nếu cần nhận `steps-*.js`.

**Interfaces — Produces:** schema spec 5.5 (`id, lesson, heading, type, prompt, explain` + theo type: `predict {code?, options[4], answer}`, `order {lines[3..8]}`, `tapline {code, bad[1..2]}`, `blank {code, blanks[][]}`). Lỗi: field lạ, type lạ, `lesson` không tồn tại, options trùng / answer ngoài phạm vi, `bad` ngoài số dòng code, số `___` ≠ `blanks.length`, backtick/`${`, id không tăng / sai track. Cảnh báo: `heading` không có trong body, `predict` > 40% cùng chỉ số trong một file.

- [ ] **Step 1: Test** (`scripts/test-play.js` + chạy `node scripts/check-steps.js` trên file mẫu lỗi tạm trong `.tmp/`): mỗi lỗi trên bị bắt; file mẫu hợp lệ không lỗi; `tapline` chấm đúng khi chạm đúng dòng; `blank` so khớp không phân biệt hoa thường và bỏ khoảng trắng thừa; `order` trộn ≠ thứ tự gốc (khi ≥ 3 dòng).
- [ ] **Step 2:** FAIL → **Step 3:** cài đặt → **Step 4:** PASS; `node scripts/validate.js` OK.
- [ ] **Step 5:** play.js: khi nạp track, nạp kèm `st:steps-<track>.js` (thiếu file → bỏ qua); step gắn thẻ theo `heading`, mồ côi → sau thẻ cuối; ưu tiên thẻ chưa có câu kiểm tra.
- [ ] **Step 6: Kiểm tra trình duyệt** bài có step mẫu; commit.
- [ ] **Step 7:** Tạo task nội dung cho kilo (Task 13) và ghi id vào `logs/focus`.

### Task 13 (T4803–T4809, kilo): Viết steps theo track

Mỗi task một track, 8 bài đầu chưa có step (theo `order`), `Owns: js/data/steps-<track>.js`, `After: T4802`, `Agent: kilo`: core (T4803), collections (T4804), concurrency (T4805), jvm (T4806), modern (T4807), spring (T4808), jpa (T4809). Nội dung task: đọc AGENTS.md §19; mỗi bài viết step cho các mục `###` chưa có câu kiểm tra khớp (2–6 step/bài, đủ 4 type trong cả task); code đúng Java 17, đoạn `predict` chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"`; đáp án `predict` rải đều; `node scripts/validate.js` OK; `node scripts/check-owned.js tasks/<file>` OK. Khi xong 7 task này, tạo đợt tiếp theo (8 bài kế tiếp mỗi track) theo cùng mẫu.

---

## Thứ tự thực hiện

Task 1 → 2 (song song được) → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13. Mỗi task: viết trong `D:/tmp-claude/grepo` (export HEAD), reviewer phản biện, chạy kiểm tra của task + `validate.js` + `check-budget.js`, kiểm tra trình duyệt (integrator), trước khi commit đối chiếu file chưa bị đổi ở HEAD kể từ lúc export, commit + push, cập nhật task file `Status: DONE`.
