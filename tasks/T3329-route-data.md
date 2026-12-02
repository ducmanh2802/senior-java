# T3329 — Giảm dữ liệu tải theo route (mock/interview/jobs/legal/projects/learn)

Status: DONE
Agent: claude
Owns: `js/core/data-manifest.js`, `js/core/app.js`, `scripts/check-budget.js`, `docs/PERFORMANCE.md`, `js/views/legal.js`, `js/views/mock.js`, `js/views/interview.js`, `js/views/jobs.js`, `js/views/projects.js`, `scripts/build-light-index.js`, `js/data/index-light.js`

Từ docs/AUDIT.md mục 12.

## Notes

Ghi chú integrator 2026-12-02: lần chạy trước bị dừng giữa chừng, đã hoàn tác. Làm lại từ đầu theo docs/AUDIT.md mục 12: legal/about đếm từ light index; mock/interview/jobs chỉ tải file câu hỏi của topic đã chọn (thêm App.needTopics hoặc mở rộng App.need, giữ tương thích); projects và learn/path dùng light index, tải dữ liệu khi mở; hạ ngân sách trong check-budget.js; cập nhật docs/PERFORMANCE.md. Nghiệm thu: node --check, node scripts/check-budget.js (ghi trước/sau), script Node tạm với scripts/browser-shim.js render các route đã đổi, node scripts/validate.js OK. Không commit, không mở trình duyệt.

Ghi chú agent (claude, 2026-12-02), DONE:
- `js/core/app.js`: thêm `App.needTopics(ids)` và `App.hasTopics(ids)`, chỉ nạp nhóm `q:<file>` của các topic được chọn. `App.need` không đổi.
- `js/core/data-manifest.js`: thêm `M.topicGroups(ids)` và nhóm `l:<file>` cho mỗi `lessons-*.js`. `needsFor('learn', 'lesson-<track>-NNN')` chỉ chờ file của track đó. Đổi route: legal/about dùng `['index']`, mock dùng `['index']`, interview dùng `['companies','index']`, `jobs/prep` dùng `['glossary']`, projects dùng `['projects','index','glossary']`. Xoá dòng `toeiclr` bị lặp.
- Các view: legal đếm bằng `App.lite()`. Mock chọn câu trên light index, khi bấm Bắt đầu mới gọi `needTopics` cho topic của các câu đã chọn (+ `algos` nếu có vòng coding); tải lỗi thì báo lỗi, đổi thiết lập hoặc rời trang thì bỏ lượt tải cũ. Interview chạy `needTopics` trước `pickSeeds` và chỉ thử 1 lần. jobs/prep hiện "Đang tải…" rồi gọi `needTopics` cho các topic trọng tâm, mỗi bộ topic thử 1 lần. Projects lấy tên bài học từ light index; câu hỏi liên quan nạp theo topic rồi mới hiện nội dung.
- `check-budget.js` trước → sau (dữ liệu chờ trước khi render): legal/about 29 619 → 544 KB, mock 23 139 → 544, interview 22 438 → 782, jobs/prep 22 471 → 271, projects 11 916 → 1 663, learn/<bài> 11 275 → ≤ 1 822 KB. Thêm ngân sách cho các route này và ngân sách 3 MB cho mỗi track của learn/<bài>. Tổng dữ liệu lazy không còn cộng trùng các nhóm `q:`/`l:`.
- Đã sinh lại `index-light.js`, vì dữ liệu của task khác làm file này cũ.
- Nghiệm thu: `node --check` các file đã sửa OK; `node scripts/check-budget.js` OK; `node scripts/validate.js` OK. Script Node tạm (scratchpad, dùng browser-shim) render legal/about, mock (setup + Bắt đầu), interview (Bắt đầu, seeds = 12), projects (danh sách + chi tiết), jobs/prep và learn/lesson-sql-001 (chỉ nạp 20 bài của track sql); không có lỗi. Chưa test trên trình duyệt.
- Đề xuất cho integrator (file ngoài task): `#/learn` (danh sách) và `#/path` vẫn chờ cả nhóm `lessons` (~11 MB). Cần sửa `learn.js` (mục lục dùng `App.lite('lessons')`) và `path.js` (`lessonById` dùng `App.lite('lessons')` thay cho `window.LESSONS`), rồi bỏ `lessons` khỏi route. `scripts/browser-shim.js` nên thêm `needTopics`/`hasTopics` chạy đồng bộ như `need`/`hasData`.
Reviewed-by: verify-only (code/UI task)
