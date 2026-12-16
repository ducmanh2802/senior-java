# Kiểm tra hiệu năng tải dữ liệu — mã mục TP

Tóm tắt: Báo cáo đo dung lượng dữ liệu trên thiết bị di động (mobile) của site tĩnh Senior Java Prep, dựa trên `scripts/check-budget.js` (chạy OK) và kích thước thực các file trong `js/data/`. Tổng thư mục `js/data` khoảng 65,8 MB raw trên 146 file duy nhất (không trùng nhóm), trong đó nhóm `questions` lớn nhất 26,7 MB (23 file), `lessons` 13,0 MB, `quiz` 8,2 MB. Mọi route cũng trả giá "shell" sẵn sàng khoảng 395 KB (index.html 18 KB + core JS 322 KB + CSS 51 KB + dữ liệu eager 4 KB) trước khi tải dữ liệu của route. Các route nhẹ nhất là pricing/news/legal/terms 0 KB; route nặng nhất là `#/sd` khoảng 2,79 MB dữ liệu và `#/dashboard` tổng cộng 1,27 MB kèm shell (ngân sách 1,5 MB). Các độn đã được cải thiện trước đó (bank/flash tải theo chủ đề, prefetch giảm từ 12 MB brotli xuống ~180 KB, sw.js v4 xóa cache cũ) vẫn còn chỗ hở: `#/learn` danh sách và `#/path` vẫn nạp toàn bộ nhóm `lessons`, `index-light.js` 646 KB tải trên mọi route, và `search-index.js` 797 KB lớn nhưng chỉ dùng khi tìm kiếm.

## Điểm mạnh
- Route bank/flash đã tải theo chủ đề: `#/bank` không chủ đề 687 KB, `#/flash` 646 KB, dưới ngân sách 800 KB; chủ đề lớn nhất spring/jpa/db 3,54 MB dưới ngân sách 4 MB (js/core/data-manifest.js, T2524).
- Prefetch lúc rảnh đã bị rút gọn: chỉ `['index','glossary','related']` khoảng 180 KB brotli, bỏ việc nạp 52,9 MB raw / 12 MB brotli mỗi lượt vào (docs/PERFORMANCE.md, 2026-12-06).
- Service worker `sw.js` chỉ 3,5 KB, cache `sjp-v4`, xóa bản commit cũ (prune) và ghim file ≥ 50 KB (113 file, ~3,7 KB brotli trong shell), phản hồi không còn opaque nhờ `crossOrigin='anonymous'` (docs/PERFORMANCE.md).
- Mọi route trong `docs/PERFORMANCE.md` bảng check-budget đều dưới ngân sách của mình, và `node scripts/check-budget.js` in `OK — không có lỗi.`

## Lỗ hổng & đề xuất

### TP-01 — Nhóm `questions` 26,7 MB là khối lớn nhất; quiz/exam/assess nạp nhóm `quiz` 8,2 MB khi bắt đầu
- Tác động: high · Effort: M · Ai làm: integrator
- Bằng chứng: `js/core/data-manifest.js` nhóm `questions` 26.727 KB (23 file q-*.js), nhóm `quiz` 8.207 KB (22 file). Route `quiz`/`exam`/`assess` chỉ chờ `index` trước render, rồi gọi `App.need(['quiz'])` khi bấm "Bắt đầu" → trên mobile 3G/4G người đợi lâu mà không có barra tiến độ.
- Đề xuất: Thêm thông báo tiến độ ("Đang tải câu hỏi…") và xử lý lỗi tải khi nạp nhóm `quiz` trong `js/views/quiz.js`, `js/views/exam.js`, `js/views/assess.js`; xem xét tách nhóm `quiz` theo chủ đề tương tự `q:<file>` đã làm cho bank/flash.

### TP-02 — `#/learn` danh sách và `#/path` còn nạp toàn bộ nhóm `lessons` 13,0 MB
- Tác động: high · Effort: M · Ai làm: integrator
- Bằng chứng: `docs/PERFORMANCE.md` mục "Còn lại": `#/learn` (danh sách) và `#/path` vẫn chờ cả nhóm `lessons` (~2,4 MB brotli / 12,999 KB raw, 24 file) vì `learn.js` gọi `App.lessons()` và `path.js` đọc `window.LESSONS`; check-budget chỉ ghi 917 KB / 1 017 KB vì manifest chưa tính phần view nạp sau render.
- Đề xuất: Chuyển `js/views/learn.js` và `js/views/path.js` sang `App.lite('lessons')` (chỉ id/title/level/track), rồi đổi route trong `js/core/data-manifest.js` thành `['index','glossary',…]` không chứa `lessons`; chỉ nạp `l:<file>` của track khi mở một bài học cụ thể.

### TP-03 — Tổng `js/data` ~65,8 MB trên 146 file phân mảnh → nhiều request trên mobile
- Tác động: medium · Effort: M · Ai làm: integrator
- Bằng chứng: `node` thống kê `js/data/` = 146 file duy nhất, 65.777 KB raw (~64,2 MB); check-budget tính với trùng nhóm là 70.753 KB. Mỗi file là một lần HTTP, trên mobile độ trễ cao nên tổng thời gian chờ lớn hơn nhiều so với máy để bàn.
- Đề xuất: Gộp các file dữ liệu nhỏ có chủ đề liên quan (ví dụ các file `quiz-*.js` nhỏ, `toeic-lr-*.js`) để giảm số lần request; giữ nhóm theo file `q:<file>`/`l:<file>` đã có cho các file lớn. Đề xuất này cần integrator sửa `js/core/data-manifest.js` và `index.html` nếu cần.

### TP-04 — Mọi route trả giá shell ~395 KB trước dữ liệu route
- Tác động: medium · Effort: S · Ai làm: integrator
- Bằng chứng: `scripts/check-budget.js` "Eager": html 18 KB + data eager 4 KB (topics.js) + core 322 KB + css 51 KB = 395 KB (ngân sách 410 KB). `#/dashboard` tổng cộng 1.272 KB (ngân sách 1.500 KB) đã gần cận ngân sách chỉ với shell + dữ liệu index.
- Đề xuất: Giám sát kích thước shell (`index.html`, `css/base.css`, `js/core/app.js`) không được vượt ngân sách 410 KB; tránh thêm thư viện hoặc code lớn vào `js/core/app.js` vì mọi route đều tải nó.

### TP-05 — `index-light.js` 646 KB là khối lớn nhất trong group `index`, tải trên mọi route
- Tác động: medium · Effort: M · Ai làm: integrator
- Bằng chứng: `js/data/index-light.js` 661.716 bytes (~646 KB), group `index` được nhét vào gần mọi route (dashboard, bank, flash, quiz, exam, mock, account, legal, interview, learn, path, assess, review, upwork…). Đây là khối lớn nhất phải tải trước khi hiển thị danh sách.
- Đề xuất: Xem xét tách `index-light.js` thành các khối nhỏ theo chủ đề hoặc lazy-load phần không cần ngay (ví dụ danh sách công ty, bài học) để route nhẹ (`#/bank`, `#/flash`) không phải tải toàn bộ 646 KB.

### TP-06 — `search-index.js` 797 KB lớn nhưng chỉ cần khi bấm tìm kiếm
- Tác động: medium · Effort: S · Ai làm: integrator
- Bằng chứng: `js/data/search-index.js` 815.752 bytes (~797 KB), group `search` không nằm trong `prefetch` (`['index','glossary','related']`) nên được nạp khi cần, nhưng file lớn và chưa có công tắc tắt/tùy chọn trên mobile.
- Đề xuất: Giữ lazy-load nhóm `search` (chỉ nạp khi người dùng bấm tìm kiếm hoặc Ctrl+K), không thêm vào prefetch; trên mobile có thể thêm nút "Bật tìm kiếm toàn văn" để người dùng chủ động nạp 797 KB này.

### TP-07 — Chủ đề lớn nhất spring/jpa/db 3,54 MB trên `#/bank/<topic>` và `#/flash/<topic>`
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: check-budget "Per topic": `#/bank/spring`, `#/bank/jpa`, `#/bank/db` = 3.541 KB (index + q-spring-data.js + glossary), lớn nhất, vẫn dưới ngân sách 4 MB; `q-spring-data.js` là file lớn nhất 2.623 KB.
- Đề xuất: Không cần sửa ngay vì dưới ngân sách, nhưng trên mobile 3G/4G 3,5 MB vẫn chậm. Có thể gợi ý người dùng bật "Tìm cả trong đáp án" chỉ khi cần (nạp toàn bộ nhóm `questions` 26,7 MB). Theo dõi kích thước `q-spring-data.js` sau mỗi đợt thêm câu hỏi.

### TP-08 — Route quiz 646 KB trước render, rồi nạp 8,2 MB nhóm `quiz` khi bấm "Bắt đầu", thiếu progress indicator trên mobile
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: check-budget route `quiz` 646 KB (`[index]`), nhưng nhóm `quiz` 8.207 KB (quiz.js, quiz-spring.js 1.393 KB, quiz-java.js 1.287 KB…) chỉ nạp sau khi bắt đầu. Trên mobile không có barra tiến độ nên dường như treo.
- Đề xuất: Trong `js/views/quiz.js`, hiển thị `<span class="ai-loading">Đang tải câu hỏi…</span>` và disable nút trong khi `App.need(['quiz'])` đang chạy; nếu lỗi thì giữ lại màn thiết lập và báo lỗi thay vì trắng trang.

### TP-09 — `#/sdlc` tải `sdlc.js` 1,3 MB đơn lẻ; `#/sd` tải nhóm `sd` 1,875 MB + index + glossary = 2,79 MB
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: check-budget route `sdlc` 1.302 KB (`[sdlc]`), route `sd` 2.793 KB (`[sd, index, glossary]`). `sd-problems.js` 1.875 KB là file lớn thứ 4 trong `js/data`.
- Đề xuất: Giữ dưới ngân sách (3,072 MB cho sd, không có ngân sách riêng cho sdlc nhưng 1,3 MB acceptable). Nếu `sdlc.js` tăng qua 2 MB thì xem xét tách theo giai đoạn SDLC.

### TP-10 — Nhóm `labs` 5,05 MB; mỗi lab route lớn nhất 2,26 MB (labs-gc.js), dưới ngân sách 2,5 MB
- Tác động: low · Effort: S · Ai làm: user (theo dõi)
- Bằng chứng: check-budget nhóm `labs` 5.050 KB (6 file), file lớn nhất `labs-gc.js` 1.109 KB; mỗi route `#/labs/lab-<id>` tối đa 2.265 KB (ngân sách 2.500 KB) nhờ tách `labs-sql` thành `labs-sql.js` / `labs-sql-2.js` theo id (≥ 43).
- Đề xuất: Giữ nguyên chiến lược tách file theo khoảng id (M.labSplit trong `js/core/data-manifest.js`); khi thêm lab sql mới, ghi vào `labs-sql-2.js` (file cuối của split) theo quy ước đã có.

## Ghi chú về quyền sở hữu
Bản báo cáo chỉ ghi file `docs/drafts/plan-v5/audit-tech-perf.md` (Owns của task T3883). Các đề xuất sửa `js/core/data-manifest.js`, `js/views/*.js`, `index.html`, `css/base.css` là của integrator/free-agent, ghi vào phần `## Notes` của file task, không tự sửa.

## Nguồn
- `scripts/check-budget.js` (chạy OK — không có lỗi)
- `js/core/data-manifest.js` (nhóm nạp lười, routes, labSplit)
- `js/data/` (kích thước file thực: 146 file, ~65,8 MB raw)
- `js/data/index-light.js` 646 KB, `js/data/search-index.js` 797 KB, `sw.js` 3,5 KB
- `docs/PERFORMANCE.md`
- `docs/drafts/plan-v5/analyze-ux-flow.md` (định dạng báo cáo tham khảo; không trùng nội dung vì báo cáo này tập trung hiệu năng tải dữ liệu, không UX)
