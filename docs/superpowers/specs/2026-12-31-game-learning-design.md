# Thiết kế: Học như chơi game ("Trận tối" + "Màn code")

Ngày: 2026-12-31. Trạng thái: bản v3 (đã qua builder check + fact-check với code, đã có câu trả lời của người dùng), chờ người dùng duyệt.

## 1. Vì sao làm

Người dùng (chủ dự án, cũng là người học chính) nói thẳng ba vấn đề khi học bài trên site:

1. **Khô khan:** mỗi bài là một khối chữ 2500–22000 ký tự (median 7000), đọc thụ động rồi mới tới bài tập.
2. **Dễ quên:** học xong là thôi, không có gì kéo bài cũ quay lại đúng lúc.
3. **Không có động lực quay lại:** mở app không thấy lý do phải vào hôm nay.

Mục tiêu: **đổi cách học**, không chỉ gắn điểm cho vui.

Thói quen thật của người dùng:
- **Buổi tối, khoảng 30 phút, trên điện thoại.** Không gõ code; chạm, đọc, trả lời, nói.
- **Màn dài trên máy tính:** ngồi làm bài tập code.

Hướng đã chọn (người dùng chọn): **hai chế độ chơi dùng nội dung có sẵn ngay bây giờ, rồi bổ sung dần các màn chơi thật** (dạng câu tương tác mới) do agent free viết theo từng track. Trong thời gian làm, kilo/opencode tạm dừng các nội dung khác (người dùng yêu cầu 31/12).

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
- G1. Một buổi tối 30 phút trên điện thoại có cấu trúc rõ: ôn bài cũ đến hạn → học bài mới theo thẻ → boss phỏng vấn. Mở là chơi, không phải chọn.
- G2. Bài học đã học **được nhắc ôn đúng hạn** và việc ôn **có chấm điểm thật** (nhớ / mơ hồ / quên), không chỉ bấm "Xong".
- G3. Trên máy tính, mỗi bài tập là một màn có 1–3 sao; mỗi chương có boss; bản đồ track cho thấy đang ở đâu và còn bao xa.
- G4. Có lý do quay lại mỗi ngày: XP, cấp độ, mục tiêu ngày, chuỗi ngày đạt mục tiêu (có thẻ đóng băng), huy hiệu.
- G5. Chạy được với 770 bài hiện có, không cần viết lại nội dung. Dạng câu tương tác mới chỉ là phần thêm dần.

**Không làm (trong đợt này)**
- Bảng xếp hạng, so điểm với người khác, tính năng mạng xã hội.
- Web push từ server (đã hết slot function: 12/12 trên Vercel Hobby). Chỉ làm nhắc lịch bằng file `.ics`.
- Sửa nội dung trong `js/data/lessons-*.js` (luật chỉ thêm; ~16 MB; agent đang sửa liên tục).
- Gọi AI tự động trong vòng chơi. AI chỉ chạy khi người dùng bấm nút (AGENTS.md §9).
- Dùng debug lab làm boss (lab không có test, chỉ tự đánh giá hoặc AI chấm có phí).

**Phản mục tiêu (làm đúng kỹ thuật mà gặp những điều này thì coi như hỏng)**
- A1. **Phạt người học:** hết tim mà bị khoá không cho học tiếp. Tim chỉ ảnh hưởng điểm thưởng, không bao giờ chặn.
- A2. **XP cày được bằng bấm vô nghĩa:** bấm "Xong" nhiều lần, đoán bừa vẫn lên điểm, luôn chọn B vẫn đúng, tự chấm 5 điểm mỗi tối để lấy XP tối đa, dán chữ "PASS" giả.
- A3. **Biến học thành chạm cho xong:** thẻ mà không bắt nhớ lại / trả lời gì thì chỉ là cuộn trang có hiệu ứng.
- A4. **Hai con số streak hoặc hai "mục tiêu hôm nay" khác nhau** trên các màn hình làm người dùng rối.
- A5. **Làm chậm hoặc vỡ site:** vượt budget dữ liệu (CI `check-budget.js`), hỏng chạy qua `file://`, tải 16 MB bài học trên điện thoại.
- A6. **Mất tiến độ khi đổi máy** (học tối trên điện thoại, làm code trên máy tính là đúng kịch bản chính).
- A7. **Ngày ra mắt xoá công sức cũ:** streak về 0, cấp 0, hay bắn 20 huy hiệu cùng lúc.

**Thành công trông thế nào:** người dùng tự mở trận tối ≥ 5 tối/tuần; hàng ôn bài học không tồn đọng (bài đến hạn quá 3 ngày ≈ 0); số bài tập có ≥ 1 sao tăng đều. Đo được bằng `store.data.daily` và `progress` sẵn có, không cần analytics.

## 3. Hiện trạng liên quan (đã đọc code và kiểm chéo, 31/12/2026; số đếm là ảnh chụp, sẽ trôi)

**Nội dung**
- 770 bài / 24 track / 862 bài tập (mọi bài có ≥ 1 bài tập) / 2622 câu kiểm tra nhanh (2–4 mỗi bài, median 4).
- Body chia bằng `### `: trung bình 8,1 mục (3–17), mục median 720 ký tự, 89% ≤ 1500 ký tự. **Không có dòng `### ` nào nằm trong khối `~~~`**, nên tách thẻ theo `/^### /m` an toàn. 509 bài có đoạn mở đầu trước `###` đầu tiên (261 bài không có). 674 bài có mục `### Liên hệ phỏng vấn` (652 bài để ở cuối).
- `App.lessons()` gắn thêm mục `### 📚 Tìm hiểu sâu hơn` vào 17 bài có `refs` lúc chạy (app.js:191) — không phải nội dung tác giả viết.
- 665 mục có sơ đồ `~~~flow`/`~~~seq` (SVG), 486 body có bảng rộng: cần kiểm tra hiển thị ở 360px.
- **Đáp án câu kiểm tra lệch nặng:** chỉ số 1 (B) đúng 71,7% (`{0:342, 1:1880, 2:317, 3:83}`). Quiz một đáp án cũng lệch về B (43%). `App.quizKeepOrder(q)` (app.js:941) đánh dấu 365/2622 câu kiểm tra nhắc tới chữ cái ("đáp án B", "tất cả đáp án trên") — các view quiz/exam/assess đã không trộn những câu này.
- Quiz bank ~4340 câu, chỉ khớp bài học theo `topic` = track; jvm chỉ 18 câu cho 56 bài, modern 16 cho 31. **Nguồn ôn dày nhất là câu kiểm tra của chính bài học.**
- Ngân hàng câu hỏi 4203 câu, 4161 câu có đoạn `**Tóm tắt:**`. 675 bài có `related` (1656 id, đều hợp lệ). File câu hỏi theo topic nặng: 0,1–3 MB raw (q-spring-data.js 2,97 MB raw / ~660 KB br).
- `window.PATH` (group `pathdata`, 79 KB): 29 chặng (3–45 bài/chặng, path-08 có 45 bài), 547 bài; **223 bài ngoài lộ trình** (tính lúc chạy); track patterns không có lộ trình.
- Bugs: 82 bài (đều có test, `minutes` 15–35), **không có field track**; chỉ nối được qua `related` (câu hỏi) hoặc `window.RELATED` (tự sinh, id → tối đa 4 id, nhiễu: bug-017, bug-019, bug-033, bug-050, bug-080 xuất hiện ở > 5 chặng). Dòng bug trong index-light có `[id, title, level, topic của related]`, không có `minutes`. Clean: 10 kata có test (group `clean`, 125 KB). Labs 447 bài không có test.

**Tiến độ & ôn lặp (js/core/app.js)**
- Một blob `localStorage['sjp.v1']`. `progress[id] = {s, t, n, iv, ef, due}`; `setStatus(id, s)` là SM-2 rút gọn (known: 3 → 8 → 22 → 62 → 180 ngày), **luôn** `bump('review')` (+`known`) rồi `save()`.
- `daily['YYYY-MM-DD'][kind]` là bộ đếm số; `log(kind, n)` nhận tên tuỳ ý. Đang ghi: `review`, `known`, `quiz` (theo phiên), `mock`, `algo`, `minutes` (tự tăng mỗi phút có tương tác), `note` (chuỗi, roadmap).
- `streak()` đếm ngày có **bất kỳ** key nào. Đang hiển thị ở **4 nơi**: dashboard (1048), roadmap (312), account (361), speak (318).
- `App.dueItems()` đã gồm lesson/lab/bug; `App.review.items()` (js/core/review.js) thêm bài tập `"<lessonId>#<n>"`. Kata `clean-*` không vào hàng ôn nào.
- Lỗi có sẵn ảnh hưởng trực tiếp:
  - learn.js:466 và bugs.js:222 chỉ `setStatus` khi chưa `known` → bài tập/bug đến hạn mà giải lại **không được xếp lịch mới**, kẹt mãi trong hàng ôn.
  - Nút Xong (learn.js:575-580) không có điều kiện, mỗi lần bấm đẩy khoảng ôn xa thêm; bài học không có mức "mơ hồ/quên".
  - Câu kiểm tra (learn.js:531-536) không lưu gì, không trộn đáp án.
  - Dashboard/roadmap lập kế hoạch với `dueItems({kinds:['question','algo']})` (dashboard.js:315, roadmap.js:292) → **bỏ qua bài học đến hạn**, trong khi số đếm trên dashboard (`App.review.count()`) tính cả → hai số lệch. Memo ở dashboard.js:315 nuôi 7 chỗ dùng coi mọi item không phải algo là câu hỏi → không được nhét lesson vào memo này.
  - Khi ôn lại bài tập, editor nạp lời giải cũ từ `sjp.lesson.<id>.<i>` → chạy test là qua ngay, ôn không có nghĩa.
  - Đường chạy offline `App.code.offline` (ai.js:463-472) chấp nhận mọi văn bản dán vào: gõ tay "PASS a / RESULT 1/1" cũng được tính qua.
- Dashboard có thẻ "Hôm nay" (dashboard.js ~746-1000) với nhiệm vụ ngày lưu lại, mục tiêu cứng `GOAL_MIN = 60` phút, và câu hoàn thành "Hoàn thành nhiệm vụ hôm nay! Chuỗi của bạn được giữ 🔥". Nguồn kế hoạch theo thứ tự ưu tiên: chuẩn bị job → kế hoạch `#/assess` (`store.data.assess.plan`) → kế hoạch JD → SRS.

**Đồng bộ (js/core/auth.js)**
- Cả `App.store.data` (trừ `theme`, `prefs`) là một dòng jsonb `user_state` (giới hạn ~2 MB). Export/import/xoá tài khoản sao chép cả object → key mới không cần sửa thêm.
- `merge()`: `progress` theo id, `t` mới hơn thắng; `daily` theo từng ngày, từng bộ đếm lấy **max** và ép `Number(v)||0` (chuỗi `note` của roadmap bị xoá mỗi lần đồng bộ — lỗi có sẵn); key cấp cao **không có luật riêng thì bản local thắng toàn bộ** → một object `game.xp` sẽ mất điểm khi đổi máy.
- Máy kéo bản mới khi đăng nhập/khôi phục phiên, khi tab hiện lại sau > 60 s, và trong lần đẩy 4 s sau mỗi lần lưu. Trên `file://` không đồng bộ.

**Hiệu năng & route**
- Mỗi route chỉ nạp group trong `DATA_MANIFEST.routes`/`needsFor`. `index-light.js` (~750 KB raw / 106 KB br) có dòng nhẹ của bài học `{id, track, order, title, level, minutes, ex}`, **không có body/check**. `App.lite('lessons')` vẫn là danh sách nhẹ đầy đủ sau khi nạp một file track; `App.lessons()`/`window.LESSONS` chỉ chứa các track đã nạp.
- Đơn vị nhỏ nhất để có body là một file track `l:lessons-<track>.js` (39–237 KB br, khoảng 1/3 là code bài tập).
- `check-budget.js` chạy trong CI: bank ~799/800 KB, learn 1021/1024 KB, eager shell 396/410 KB → **không thêm byte vào index-light.js; lõi nạp sẵn chỉ còn ~14 KB**. Route không có mục budget thì chỉ in ra, không chặn.
- Dữ liệu ra production chậm một lượt push (DATA_SHA), view ra ngay → view phải chịu được dữ liệu/field chưa có.
- Thanh tab điện thoại cố định 5 cột (base.css:207-214), nằm ngoài `<main>`; tab "Ôn tập" mang badge số bài đến hạn (`data-badge="review"`, index.html:120).
- Không có Notification/Push nào. `App.speech` (STT miễn phí) dùng được. TTS trình duyệt đang có ở 5 nơi (interview.js, speak.js, toeic.js, toeiclr.js, answer.js — answer.js đã là code lõi dùng chung).
- `App.need`/`needTopics` không bao giờ reject khi lỗi mạng; kiểm tra bằng `App.hasTopics(ids)` sau khi await. `saveData()` (app.js:630) là hàm nội bộ, chưa export.

**Quyền sở hữu file:** `js/core/*`, `index.html`, `css/base.css`, `scripts/validate.js`, `scripts/check-budget.js`, `scripts/build-light-index.js`, `sw.js`, `manifest.json` là của integrator. Agent free sửa js/css không thuộc task sẽ bị guard trong `scripts/agent-cli.sh` khôi phục. → Phần lõi và view do integrator (Claude) làm; agent free làm phần nội dung (dạng câu tương tác).

## 4. Các cách đã cân nhắc

| Cách | Nội dung | Được | Mất |
|---|---|---|---|
| A. Lớp phần thưởng | XP, cấp, streak + đóng băng, mục tiêu ngày, huy hiệu; sửa lỗi ôn lặp | Rẻ, nhanh | Bài vẫn khô (vấn đề 1 còn nguyên) |
| **B. Hai chế độ chơi trên nội dung có sẵn** | Gồm A + Trận tối (điện thoại) + Màn code có sao, boss, bản đồ (máy tính) | Giải cả 3 vấn đề, dùng được ngay trên 770 bài | Mỗi bài chỉ 2–4 câu kiểm tra → khoảng 40% thẻ có câu hỏi đi kèm |
| C. Viết lại thành màn chơi thật | Đoán output, xếp dòng code, chạm dòng lỗi, điền chỗ trống | Hết khô nhất | Schema mới + engine + nội dung mới cho 770 bài, nhiều tuần |

**Người dùng chọn: B, rồi bổ sung dần C.** Dạng câu của C được thêm theo track, gắn vào các thẻ chưa có câu hỏi; ưu tiên Java core + Spring (trọng tâm học của người dùng).

## 5. Thiết kế

### 5.1 Lõi game: `js/core/game.js` (mới, integrator) → `App.game`

Nạp sẵn sau `review.js` trong index.html, **≤ 8 KB** (eager shell còn ~14 KB); chuỗi hiển thị đặt trong các view, không đặt trong game.js. Không lưu gì dễ mất khi đổi máy; cái gì suy ra được thì suy ra.

**XP — lưu và đồng bộ**
- Ghi bằng `App.store.log('xp', n)` → `daily[day].xp`. Tổng XP = cộng mọi ngày.
- Đồng bộ dùng luật max theo ngày có sẵn: dùng lần lượt điện thoại rồi máy tính thì cộng đúng **nếu máy thứ hai đã kéo bản mới trước khi ghi XP** (thường đúng vì máy kéo khi mở/hiện tab). Hai máy cùng học một ngày mà không đồng bộ giữa chừng (offline, `file://`) thì thiếu điểm — chấp nhận, không làm bộ đếm theo thiết bị.

**XP — bảng điểm** (một chỗ duy nhất trong game.js, để chỉnh)

| Hành động trong game | XP |
|---|---|
| Thẻ học xong (có thao tác nhớ lại, xem 5.2) | 2 |
| Câu hỏi trong thẻ trả lời đúng lần đầu | 5 (× hệ số combo) |
| Ôn một bài đến hạn: theo số câu đúng | 5 / câu đúng |
| Hoàn thành bài mới trong trận tối (lần đầu) | 20 |
| Boss phỏng vấn (một lần / câu / ngày, tự chấm bao nhiêu cũng vậy) | 20 |
| Màn code: mỗi sao **mới** đạt được | 15 / sao |
| Boss chương (bug/kata) qua test, lần đầu | 40 + 10 / sao mới |
| Đạt mục tiêu ngày | 20 (một lần/ngày) |
| Học ở chế độ khác (bank, flash, quiz, mock, algo, interview…) — người dùng chốt 31/12: **có tính, có trần** | suy ra, tối đa **60 / ngày** (xem dưới) |

- **XP ngoài game** (người dùng chọn "tính, có trần"): suy ra lúc chạy từ bộ đếm sẵn có, không cần móc vào từng view: `min(60, 2·known' + 1·review' + 10·quiz + 15·mock + 10·algo')`. Dấu `'` = phần **không do game gây ra**: mỗi khi chính game gọi `setStatus` hoặc `log('algo')` (ôn nhanh, boss, qua test trong màn code), game.js ghi thêm bộ đếm `daily.gr` / `daily.gk` / `daily.ga`; XP ngoài game tính trên `review − gr`, `known − gk`, `algo − ga` (không âm). Trần 60 < mục tiêu 100 → muốn đạt mục tiêu vẫn phải chơi game, nhưng hôm nào chỉ ôn ở chỗ khác vẫn được ghi nhận. Cày "Đã thuộc" ở ngân hàng tối đa chỉ 60 XP.

- **Chống cày (A2):** XP chỉ trao khi hành động làm thay đổi trạng thái thật (lần đầu đúng, sao mới, bài đến hạn được ôn, bài mới lần đầu). Bấm Xong lặp lại, ôn bài chưa đến hạn, chạy lại test đã có sao → 0 XP. Tự chấm boss không ảnh hưởng XP.
- **Trộn đáp án:** mọi câu trắc nghiệm trong game trộn bằng `App.shuffle` + ánh xạ lại chỉ số, **trừ** câu `App.quizKeepOrder(q)` (giữ thứ tự tác giả vì lời giải nhắc chữ cái).
- **Cấp độ:** suy từ tổng XP. Cấp n cần `50·n·(n+1)` XP tích luỹ (cấp 1 = 100, cấp 5 = 1500, cấp 10 = 5500, cấp 20 = 21000).

**Mục tiêu ngày & chuỗi ngày**
- Mục tiêu ngày mặc định **100 XP** (≈ một trận tối 25–30 phút). Người dùng đổi được (50 / 100 / 150 / 200); lưu `prefs.gameGoal` (theo từng máy — chấp nhận, vì ngày đạt mục tiêu được ghi lại).
- Khi XP hôm nay ≥ mục tiêu: `daily[today].goal = 1` (+20 XP một lần). Là số nên đồng bộ đúng. `daily` chỉ được chứa số.
- **Chuỗi ngày đạt mục tiêu** = số ngày liên tiếp có `goal = 1` hoặc `freeze = 1`, tính lùi từ hôm nay (nếu hôm nay chưa đạt thì tính từ hôm qua).
- **Một con số streak (A4):** cả 4 nơi đang gọi `store.streak()` (dashboard, roadmap, account, speak) chuyển sang `App.game.streak()`. `store.streak()` giữ nguyên trong app.js nhưng không còn hiển thị.
- **Thẻ đóng băng:** cứ 7 ngày đạt mục tiêu liên tiếp được 1 thẻ, giữ tối đa 2. Số thẻ còn tính bằng **duyệt lịch sử theo thứ tự ngày** (cộng thẻ khi đủ 7 ngày, trừ khi gặp ngày `freeze`, chặn trần 2 ở mỗi bước).
  - Tự dùng thẻ: khi mở app thấy ngày hôm qua (hoặc hai ngày gần nhất) bỏ lỡ và còn thẻ → ghi `daily[ngày bỏ lỡ].freeze = 1`, báo "Đã dùng 1 thẻ đóng băng".
  - **Chỉ tự dùng khi chắc dữ liệu đã mới:** đồng bộ không bật (`!App.auth.enabled` hoặc chưa đăng nhập), hoặc đã có một lần đồng bộ thành công trong phiên này (`App.sync.status === 'idle'` và `lastSyncAt` sau lúc mở trang). Nếu chưa thì hoãn tới lần đồng bộ xong. Lý do: `freeze = 1` đã ghi thì không gỡ được (luật max).

**Ngày ra mắt (A7)** — hằng `GAME_START` trong game.js (ngày ship P1):
- Ngày **trước** `GAME_START`: không ghi gì mới; game **suy ra** lúc chạy (mọi máy cho cùng kết quả):
  - XP ngày cũ = `2·known + 1·review + 10·quiz + 15·mock + 10·algo`, tối đa 150/ngày.
  - Ngày cũ tính là "đạt mục tiêu" nếu có bất kỳ `review/known/quiz/mock/algo > 0` hoặc `minutes ≥ 10` → chuỗi đang có không bị reset.
- Lần đầu mở sau khi ship: mọi huy hiệu đang đạt được đánh dấu "đã thấy" lặng lẽ, chỉ hiện một thẻ chào "Bạn đang ở cấp N với X XP từ quá trình học trước".

**Huy hiệu**
- Suy ra từ `progress`/`daily`/sao, không lưu danh sách. Chỉ lưu tập "đã chúc mừng" ở localStorage riêng `sjp.game.seen` (theo máy).
- Bộ đầu (12): Trận tối đầu tiên; Chuỗi 3 / 7 / 30 ngày; 10 / 50 / 100 bài xong; Ôn sạch hàng đợi (0 bài quá hạn sau một trận); 10 màn 3 sao; Boss chương đầu tiên; Hoàn thành một chương; Hoàn thành một track.

**Sao màn code**
- Cần đồng bộ và không suy ra được → **key mới `store.data.game = { stars: { "<id>": {s: 0..3, ms, at, self?} } }`**, `id` là `"<lessonId>#<n>"` hoặc id boss (`bug-…`, `clean-…`). `self: 1` = sao từ kết quả dán tay (xem 5.3).
- Integrator thêm luật merge trong `auth.js`: theo từng id, `s` lớn hơn thắng; bằng nhau thì `ms` nhỏ hơn thắng. Thêm test vào `scripts/test-sync.js` (đổi thứ tự hai bên cho cùng kết quả). Thêm `game: {stars:{}}` vào `normalize()` của app.js.
- Kích thước: ≤ ~950 id (862 bài tập + 82 bug + 10 kata) × ~40 byte ≈ 40 KB, xa giới hạn 2 MB.
- Một sao mới có thể được trao XP ở cả hai máy nếu cả hai đạt trước khi đồng bộ — chấp nhận (hiếm).

**API `App.game`** (để view chỉ gọi, không tự tính):
`xp()`, `xpToday()`, `level()` → `{level, into, need}`, `award(kind, n)`, `goal()`/`setGoal(n)`, `streak()`, `freezes()`, `maybeApplyFreeze()`, `badges()` → `[{id, got, at?}]`, `newBadges()`/`markSeen(ids)`, `stars(id)`, `setStars(id, s, ms, self)` (chỉ ghi khi tốt hơn; trả về số sao mới), `nextLesson(opts)` (5.4).

### 5.2 Trận tối — view mới `#/play` (điện thoại trước, máy tính vẫn dùng được)

Mở `#/play` là thấy ngay trận hôm nay, một nút "Bắt đầu". Phiên gồm 3 phần, tổng ~30 phút, dừng giữa chừng được và chơi tiếp (trạng thái phiên lưu ở localStorage riêng `sjp.play.session`, không đồng bộ).

~~~text
┌ Trận tối · 31/12 ─────── 🔥 12 · Lv 7 ┐
│ ▓▓▓▓▓▓░░░░ 60/100 XP hôm nay          │
│ Đang học: Spring ▾                     │
│ 1. Ôn nhanh     4 bài đến hạn  ~8'    │
│ 2. Màn mới      Spring · Bài 12  ~15' │
│ 3. Boss         1 câu phỏng vấn  ~5'  │
│        [ Bắt đầu ]   ⏰ Nhắc 20:00    │
└───────────────────────────────────────┘
~~~

**Dữ liệu route:** `routes.play: ['index']` (budget 800 KB, thêm mục vào `check-budget.js`). Sau lần render đầu, view `App.need(['pathdata'])` để tính bài tiếp theo và chương; tới lúc cần thì `App.need(['l:lessons-<track>.js'])`. Có bộ đếm thế hệ để bỏ kết quả cũ (như mock). Danh sách/thứ tự bài lấy từ `App.lite('lessons')`; body/check lấy từ `window.LESSONS` của track đã nạp.

**"Đang học: <track> ▾"** — bộ chọn track của trận tối (xem 5.4). Mặc định suy ra; người dùng ghim một track thì lưu `prefs.playTrack`.

**Phần 1 — Ôn nhanh (~8 phút)**
- Bài học đến hạn từ `App.dueItems({kinds:['lesson']})`, quá hạn lâu nhất trước, tối đa 4 bài và 3 track mỗi phiên (mỗi track một file nạp); bài còn lại để mai.
- Mỗi bài: tiêu đề + 2 câu kiểm tra của bài (bài 3–4 câu thì chọn 2 câu xoay vòng theo `progress.n`), trộn theo luật 5.1. Ánh xạ thành điểm ôn thật: 2/2 → `setStatus(lessonId, 'known')`, 1/2 → `'review'`, 0/2 → `'unknown'` + nút tuỳ chọn "Học lại theo thẻ" (chơi lại phần 2 với bài này, không có +20 XP bài mới).
- Không có bài đến hạn → bỏ qua, ghi "Hàng ôn trống 🎉".
- Bài tập code đến hạn (`kind 'exercise'`) **không** ôn trên điện thoại: một dòng "3 màn code đến hạn — làm trên máy tính".

**Phần 2 — Màn mới (~15 phút)**
- Bài = `App.game.nextLesson({track})`. Nạp file track.
- **Thẻ:** tách body tác giả viết theo `/^### /m` (bỏ mục `### 📚 Tìm hiểu sâu hơn` do app gắn thêm, nếu có — hiện như thẻ cuối không cần nhớ lại). Đoạn trước `###` đầu là thẻ mở đầu (nếu có). **Giữ nguyên thứ tự tác giả.** Mỗi thẻ render bằng `App.md()` trong khung cao tối đa ~1 màn hình, cuộn trong thẻ nếu dài; sơ đồ và bảng cho cuộn ngang.
- **Thẻ nào cũng có một thao tác nhớ lại (A3):**
  - Có câu kiểm tra phân vào thẻ → trả lời câu hỏi. Phân câu kiểm tra (2–4) vào thẻ theo độ khớp từ khoá (so không dấu, xác định), mỗi câu một thẻ; câu không khớp đặt sau thẻ cuối.
  - Có dạng câu tương tác (5.5) gắn vào thẻ → chơi câu đó (ưu tiên cho thẻ chưa có câu kiểm tra).
  - Còn lại → thẻ hiện tiêu đề mục trước, người học tự nhớ "mục này nói gì" rồi chạm "Lật" để đọc; cuối thẻ chọn **"Nắm rồi" / "Đọc lại"**. "Đọc lại" đưa thẻ về cuối hàng một lần.
- Tim ❤❤❤ và combo: sai câu hỏi mất 1 tim, đúng liên tiếp tăng combo (×1, ×1,5 từ 3 câu, ×2 từ 5 câu). **Hết tim vẫn học tiếp (A1)**, chỉ mất thưởng "Không mất tim" (+15 XP) cuối màn.
- Cuối màn: `setStatus(lessonId, 'known')` (lên lịch ôn) + 20 XP (lần đầu) + tổng kết (câu sai kèm `explain`) + dòng "Màn code của bài này đang chờ bạn trên máy tính".

**Phần 3 — Boss phỏng vấn (~5 phút)**
- Câu hỏi = câu đầu tiên trong `l.related` có trong ngân hàng, ưu tiên câu chưa `known`. Bài không có `related` → đề "Giải thích bằng lời: <tiêu đề mục Liên hệ phỏng vấn / tiêu đề bài>", tham chiếu là mục `### Liên hệ phỏng vấn` của bài.
- Nạp file câu hỏi bằng `App.needTopics([topic])` **khi bắt đầu phần 3**; nạp sớm từ đầu phần 2 chỉ khi mạng tốt (`navigator.connection.effectiveType === '4g'` và không `saveData`). Chi phí: ~0,1–0,7 MB br mỗi topic lần đầu (service worker cache cho lần sau). Sau khi await, kiểm tra `App.hasTopics([topic])`; không có → dùng phương án "Liên hệ phỏng vấn".
- Luồng: hiện câu hỏi → nói bằng mic (`App.speech.start({lang:'vi'})`; ẩn mic nếu không hỗ trợ, cho gõ hoặc "Trả lời trong đầu") → hiện đoạn `**Tóm tắt:**` làm tham chiếu (nút xem đầy đủ) → tự chấm 1–5 → ánh xạ như mock.js:1342-1344 (≥ 4 → known, 3 → review, còn lại unknown) vào `setStatus(questionId, …)`. Hiện `App.ui.speechStats` nếu có ghi âm.
- Nút "Chấm bằng AI" tuỳ chọn, chỉ chạy khi bấm (`App.ai.grade`, `.ai-loading`, disable nút, try/catch + `App.ui.error`). Không ảnh hưởng XP.

**Kết thúc trận:** tổng kết XP, cấp, chuỗi ngày, huy hiệu mới (hiệu ứng nhẹ, tôn trọng `prefers-reduced-motion`). Sau đó, lúc rảnh, nạp sẵn file track của bài ngày mai để service worker cache (bỏ qua khi `saveData`).

**Nhắc lịch:** nút "⏰ Nhắc" (chọn giờ, mặc định 20:00) tải file `.ics` dựng phía client (VEVENT lặp hằng ngày, VALARM). Thuộc tính URL = `location.origin + '/#/play'` khi chạy http(s); trên `file://` bỏ URL.

**Điều hướng:** thêm "Trận tối" vào nhóm "Học" của nav; trên điện thoại đổi tab "Ôn tập" thành **"Trận tối"** và **chuyển badge `data-badge="review"` sang tab này** (giữ lưới 5 cột). "Ôn tập hôm nay" vẫn vào được từ menu Học. Thêm shortcut "Trận tối" vào `manifest.json`.

**Dashboard — một thẻ "Hôm nay" duy nhất (A4, theo lựa chọn của người dùng):**
- Đầu thẻ: thanh XP hôm nay / mục tiêu + 🔥 chuỗi ngày + cấp. Mục tiêu 60 phút (`GOAL_MIN`) bỏ, thay bằng mục tiêu XP.
- Dòng đầu tiên: **Trận tối** (chưa chơi / đang dở phần N / đã xong), kèm "N bài học đến hạn" nếu có, link `#/play`.
- Các nhiệm vụ cũ giữ nguyên nguồn và thứ tự ưu tiên (chuẩn bị job → kế hoạch `#/assess` → JD → SRS), mỗi dòng ghi "+XP" ước tính, chung trần 60 XP ngoài game.
- Câu hoàn thành đổi thành "Đạt mục tiêu hôm nay! 🔥 Chuỗi N ngày" và chỉ hiện khi `daily[today].goal = 1` (không còn hiện khi chỉ xong danh sách nhiệm vụ).

**Phím tắt (máy tính):** `1`–`4` chọn đáp án, `Space`/`Enter` tiếp, `R` đọc lại, `M` bật mic; có gợi ý `<kbd>`.

### 5.3 Màn code — trên máy tính, trong `#/learn/<id>`, `#/bugs/<id>`, `#/clean/<id>` và bản đồ `#/play/map`

**Sao cho mỗi bài tập** (`"<lessonId>#<n>"`):
- ★ chạy test qua hết.
- ★★ không mở gợi ý nào và không mở lời giải trong lần chơi đó.
- ★★★ xong trong thời gian mục tiêu = `round(l.minutes × 0,6 / số bài tập)` phút, tối thiểu 8 phút. Đồng hồ tự chạy ở lần gõ phím đầu tiên trong editor; hiện ở thanh bài tập, có nút tạm dừng (tạm dừng thì mất điều kiện ★★★ của lần đó).
- **Đường offline** (dán kết quả, `App.code.offline` onResult): chỉ cho ★, đánh dấu `self: 1`, không cho ★★/★★★ (A2).
- Nút **"Chơi lại màn"** nạp lại `starter` (không dùng nháp cũ), reset đồng hồ và gợi ý. Lần ôn bài tập đến hạn cũng bắt đầu từ starter.
- Lưu bằng `App.game.setStars(...)`; XP chỉ cho sao **mới**.
- Sửa learn.js: theo dõi `hintsShown`, cờ `solutionShown`, thời gian; gọi `setStatus(exId, 'known')` mỗi lần qua test **khi bài tập chưa known hoặc đang đến hạn**. Hiện sao trên thanh bài tập và tổng sao trong mục lục `#/learn`.

**Bản đồ track** `#/play/map` (và `#/play/map/<track>`):
- Route data: `['index','pathdata','related']` (~1150 KB raw; thêm mục budget `play/map` 1200 KB). Track patterns nạp thêm `clean` khi mở.
- Chương = chặng của `window.PATH`; chặng > 8 bài cắt thành chương con 5–8 bài theo thứ tự trong chặng (path-08 45 bài → 6 chương con). Bài ngoài lộ trình (223, tính lúc chạy) → chương theo track, cắt 5–8 bài theo thứ tự `App.lite('lessons')`.
- Trạng thái chương:
  - **done** = mọi bài trong chương `known` (đã từng hoàn thành; không xét câu hỏi như path.js).
  - **current** = chương chưa done đầu tiên của chặng hiện tại (hoặc của track đang chọn).
  - **locked** = chương con kế thừa trạng thái khoá của chặng (`requires`); chương ngoài lộ trình không bao giờ khoá.
  - **ready** = còn lại.
  - **Khoá mềm:** chương khoá vẫn mở bài được, chỉ hiện "Nên học chương trước".
- Mỗi ô bài: đã xong / chưa, tổng sao bài tập. Hiển thị dạng con đường dọc, chạy tốt ở 360px; desktop rộng thì 2 cột. Bản đồ không hiện đồng hồ boss (index không có `minutes`).

~~~text
 Spring · Chương 3: Transaction        ★ 7/15
   ●──●──●──◐──○        (đã xong ● / đang ◐ / chưa ○)
   └ Boss: Self-invocation @Transactional (bug)
~~~

**Boss chương** (chọn tự động khi dựng bản đồ, xác định):
1. Bug nối với các bài trong chương qua `window.RELATED`, xếp theo số bài trỏ tới; bỏ bug "rải khắp" (xuất hiện ở > 5 chặng, tính lúc chạy).
2. Không có → bug có topic `related` trùng track (từ dòng bug trong index).
3. Track patterns → kata trong `window.CLEAN`.
4. Vẫn không có → "Chương này chưa có boss" (không bịa). Ước tính ~120 chương, ~95% có boss bug.
- Boss sáng khi chương xong ≥ 80% bài (khoá mềm như trên). Mở boss = đi tới `#/bugs/<id>` hoặc `#/clean/<id>` với chế độ boss: đồng hồ = `minutes` của bài; sao ★ qua test, ★★ không gợi ý / lời giải, ★★★ trong giờ; đường offline chỉ ★. Sửa bugs.js (đồng hồ, cờ gợi ý, lưu sao, sửa lỗi kẹt hàng ôn ở bugs.js:222) và clean.js (đồng hồ, cờ gợi ý, lưu sao).

### 5.4 Sửa lỗi ôn lặp, thống nhất "bài tiếp theo"

- learn.js:466, bugs.js:222: lên lịch lại khi qua test lúc item đang đến hạn. (clean.js không cần: kata không vào hàng ôn.)
- Dashboard và roadmap: **không** sửa memo `dueItems({kinds:['question','algo']})`. Dashboard hiện bài học đến hạn trong dòng Trận tối của thẻ "Hôm nay" (`App.dueItems({kinds:['lesson']})`, xem 5.2); roadmap thêm một dòng "N bài học đến hạn → Trận tối". Ghi rõ nhãn số đếm (câu hỏi / tất cả).
- `App.game.nextLesson({track})` — quy tắc duy nhất cho dashboard, "Học tiếp" của `#/learn` và trận tối:
  - "Chưa học" = bài **chưa có mục trong `progress`** (chưa từng hoàn thành). Bài đã học mà đang `review/unknown` thuộc hàng ôn (phần 1), không quay lại làm "bài mới".
  - Nguồn thứ tự, ưu tiên: (1) track người dùng ghim (`prefs.playTrack`) → bài chưa học đầu tiên của track đó theo thứ tự PATH rồi `order`; (2) kế hoạch `#/assess` nếu có (`store.data.assess.plan`, đi theo thứ tự chặng của kế hoạch); (3) chặng PATH hiện tại; (4) thứ tự `App.lite('lessons')`.
  - Cần `pathdata`: view nào gọi mà chưa có thì `App.need(['pathdata'])` sau lần render đầu rồi tính lại (không thêm vào route vì budget learn/play).
  - path.js giữ quy tắc riêng trong trang lộ trình.
- Sửa kèm (nhỏ, lỗi có sẵn chạm cùng file): luật merge cho `daily[d].note` dạng chuỗi trong auth.js (giữ chuỗi không rỗng, ưu tiên local) để ghi chú roadmap không bị xoá khi đồng bộ.

### 5.5 Màn chơi thật — dạng câu tương tác (thêm dần, agent free viết)

**Dữ liệu:** file mới theo track `js/data/steps-<track>.js` → `window.LESSON_STEPS`. Không đụng `lessons-*.js` và allow-list của bài học.

~~~js
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-spring-001',          // step-<track>-NNN
  lesson: 'lesson-spring-012',    // id bài có thật
  heading: 'Proxy hoạt động thế nào', // nguyên văn dòng ### (bỏ "### "); '' = đoạn mở đầu
  type: 'predict',                // 'predict' | 'order' | 'tapline' | 'blank'
  prompt: `markup ngắn`,
  // predict: code + options[4] + answer (đoán output / hành vi)
  // order:   lines[] đúng thứ tự (app tự trộn), 3–8 dòng
  // tapline: code + bad: [số dòng 1-based] (1–2 dòng lỗi)
  // blank:   code có ô ___ + blanks: [[đáp án chấp nhận…]] (so khớp không phân biệt hoa thường, bỏ khoảng trắng thừa)
  explain: `markup: vì sao đúng, vì sao phương án sai là sai`
}
);
~~~

- **Neo bằng tiêu đề mục, không bằng số thứ tự**, vì bài học vẫn bị sửa liên tục (87 commit vào `lessons-*.js` trong tháng 12). Tiêu đề bị đổi → step "mồ côi": play.js hiện nó sau thẻ cuối của bài; validator chỉ **cảnh báo** (không chặn commit của task sửa bài học).
- Validator mới `scripts/check-steps.js` (gọi từ validate.js như check-aws.js): schema từng type, `lesson` tồn tại (lỗi), `heading` có trong body (cảnh báo), không backtick/`${`, đáp án `predict` rải đều (cảnh báo khi > 40% cùng chỉ số), id tăng dần.
- Manifest: group `st:steps-<track>.js` sinh tự động như group `l:`; trận tối nạp kèm file track (không bắt buộc — thiếu thì thẻ dùng cách nhớ lại mặc định). Mọi file js/data phải khai báo trong manifest.
- Kích thước dự kiến: ~6 step/bài × ~600 byte ≈ 3,6 KB/bài; track spring ≈ 170 KB raw. Chỉ nạp ở `#/play`.
- Thứ tự viết (task cho kilo, mỗi task một track, 5–8 bài/task): core → collections → concurrency → jvm → modern → spring → jpa, rồi các track khác. Mỗi task: đọc bài, viết step cho các thẻ chưa có câu kiểm tra; đoạn code `predict` phải đúng Java 17 và nên chạy thử bằng JDK trên máy.
- Có thể thêm sau, ngoài đợt này: câu kiểm tra theo thẻ cho các bài thiếu (type `predict` trong cùng file steps).

## 6. Chia giai đoạn & ai làm

| Giai đoạn | Nội dung | Ai làm | File chính |
|---|---|---|---|
| P1. Nền | game.js (≤ 8 KB); luật merge `game` + `note` + test-sync; normalize; sửa lỗi ôn lặp; `nextLesson`; 4 nơi hiển thị streak; dòng bài học đến hạn ở dashboard/roadmap | Claude (integrator) | js/core/game.js, auth.js, app.js, index.html, learn.js, bugs.js, dashboard.js, roadmap.js, account.js, speak.js, scripts/test-sync.js |
| P2. Trận tối | view `play` (3 phần), nhắc `.ics`, nav/tab/badge/manifest/i18n/budget | Claude | js/views/play.js, css/views/play.css, index.html, data-manifest.js, i18n.js, check-budget.js, manifest.json |
| P3. Màn code | sao + đồng hồ + chơi lại (learn/bugs/clean); bản đồ `#/play/map`; boss chương | Claude | learn.js, bugs.js, clean.js, play.js |
| P4. Màn chơi thật | schema + check-steps.js + manifest group + renderer step trong play | Claude | scripts/check-steps.js, validate.js, data-manifest.js, play.js |
| P4b. Nội dung step | steps-<track>.js theo thứ tự track | kilo (qua `logs/focus`) | js/data/steps-*.js |

- Mỗi giai đoạn commit + push riêng, chạy được độc lập. P1 có giá trị ngay (hết kẹt hàng ôn, dashboard đúng).
- Trong thời gian này kilo/opencode chỉ nhận task trong `logs/focus`. Task P4b được đưa vào `logs/focus` khi P4 xong schema + validator.
- Kiểm tra mỗi giai đoạn: `node scripts/validate.js`, `node scripts/test-sync.js`, `node scripts/check-budget.js` (eager ≤ 410 KB, play ≤ 800 KB, play/map ≤ 1200 KB), `node --check`, test giao diện bằng trình duyệt ở 360px + desktop, sáng/tối (integrator được dùng trình duyệt; agent free thì không). Test logic game.js bằng một script Node với `scripts/browser-shim.js` (XP, cấp, chuỗi, thẻ đóng băng duyệt theo ngày, backfill trước `GAME_START`).

## 7. Quyết định tôi tự đặt (người dùng chưa xác nhận)

- Mục tiêu ngày mặc định 100 XP; bảng XP và công thức cấp ở 5.1; boss phỏng vấn cố định 20 XP.
- Hết tim không chặn học.
- Cả 4 nơi hiển thị streak chuyển sang chuỗi ngày đạt mục tiêu; ngày trước khi ra mắt suy ra từ hoạt động cũ để chuỗi không bị reset.
- Trên điện thoại, tab "Ôn tập" đổi thành "Trận tối" (giữ badge số bài đến hạn).
- Boss phỏng vấn tự chấm, AI chỉ khi bấm nút và không ảnh hưởng XP.
- Bài tập code không xuất hiện trên điện thoại.
- Mục tiêu thời gian ★★★ = `minutes × 0,6 / số bài tập`, tối thiểu 8 phút; kết quả dán tay chỉ cho ★.
- Chương con 5–8 bài; boss sáng khi chương xong ≥ 80%; không dùng lab làm boss.
- Ôn nhanh tối đa 4 bài và 3 track mỗi phiên.
- "Bài tiếp theo": track ghim → kế hoạch `#/assess` → chặng PATH → thứ tự track; có bộ chọn track trong trận tối.
- Step neo theo tiêu đề mục; step mồ côi chỉ cảnh báo.
- Sửa luôn lỗi ghi chú roadmap bị xoá khi đồng bộ (cùng file auth.js).

## 8. Để người xây dựng tự quyết

- Bố cục, màu, hiệu ứng cụ thể (trong khuôn base.css, biến CSS, sáng/tối, 360px).
- Cách đo độ khớp từ khoá khi phân câu kiểm tra vào thẻ (miễn là xác định).
- Tên/biểu tượng huy hiệu, câu chữ thông báo.
- Cấu trúc nội bộ của play.js (một file view, có thể tách hàm), miễn tuân thủ AGENTS.md §7.
- Có gom TTS trình duyệt thành helper dùng chung hay không (không bắt buộc; answer.js đã có `speak()` có thể tách ra).
- Có export `saveData()` từ app.js hay kiểm tra `navigator.connection` ngay trong play.js.

## 9. Người dùng đã quyết

- Hướng B (hai chế độ chơi) rồi bổ sung dần C (màn chơi thật) — 31/12.
- Kilo/opencode tạm dừng nội dung khác, chỉ làm task của mục này (`logs/focus`) — 31/12.
- Học ở chế độ khác **có tính XP, có trần 60/ngày**; dashboard gộp thành một thẻ "Hôm nay" với Trận tối đứng đầu — 31/12.
