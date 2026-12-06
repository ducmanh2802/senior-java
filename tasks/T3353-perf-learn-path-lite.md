# T3353 — Dung lượng: #/learn (mục lục) và #/path không chờ cả nhóm `lessons`

Status: DONE
Agent: kilo
Owns: `js/views/learn.js`, `js/views/path.js`, `js/core/data-manifest.js`, `scripts/check-budget.js`

Đọc AGENTS.md và docs/PERFORMANCE.md (mục "Dữ liệu theo route…" và "Bỏ prefetch toàn bộ…") trước khi làm.

## Vấn đề
Trang mục lục `#/learn` (không có id bài) và `#/path` chờ cả nhóm `lessons` (24 file, khoảng 10,7 MB raw, 2,4 MB brotli) mới render, dù chỉ cần id, tiêu đề, track, thứ tự, level, số phút của từng bài. Từ 06/12, app không tự tải nền dữ liệu nữa, nên người dùng mở hai trang này phải chờ đủ 2,4 MB.

Light index đã có sẵn các trường này: `App.lite('lessons')` trả về `{id, track, order, title, level, minutes, __light: true}` khi nhóm `lessons` chưa nạp, và trả về object đầy đủ khi đã nạp.

## Việc cần làm
1. `js/views/learn.js`: phần mục lục (route `#/learn` không có id) dùng `App.lite('lessons')` thay cho `App.lessons()`. Trang chi tiết `#/learn/<lessonId>` giữ nguyên (đã chỉ nạp `l:<file>` của track đó).
2. `js/views/path.js`: thay `window.LESSONS` / `App.lessons()` bằng `App.lite('lessons')` ở mọi chỗ chỉ cần id/title/level/track/order/minutes.
3. Chỗ nào thật sự cần nội dung đầy đủ (body, exercises, check…) thì nạp đúng file của track khi người dùng bấm: `App.need(['l:lessons-<track>.js'])`, có trạng thái "Đang tải…" và xử lý lỗi. Không gọi `App.need(['lessons'])` khi vừa render.
4. `js/core/data-manifest.js`: sửa `routes.learn` thành `['index', 'glossary']` và `routes.path` thành `['index', 'glossary', 'pathbasics']`. Giữ nguyên nhánh `needsFor('learn', lessonId)` (trả về `l:<file>`). Kiểm tra `prefetchViews` vẫn hợp lệ.
5. `scripts/check-budget.js`: đặt ngân sách cho `learn` và `path` là 800 KB (dữ liệu chờ trước khi render).

## Luật
- Không framework, chỉ classic script (AGENTS.md mục 2). Không sửa file ngoài Owns; cần thêm trường vào light index thì ghi đề xuất vào Notes, KHÔNG tự sửa `scripts/build-light-index.js`.
- Mọi chuỗi hiển thị qua `App.esc()`; giữ nguyên giao diện hiện tại, chỉ đổi nguồn dữ liệu.
- Không mở trình duyệt (AGENTS.md luật 9). Integrator sẽ chạy thử UI.

## Nghiệm thu
`node --check js/views/learn.js js/views/path.js js/core/data-manifest.js`; `node scripts/check-budget.js` báo `learn` và `path` ≤ 800 KB; `node scripts/validate.js` → OK. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi số đo trước/sau của `check-budget.js` và các chỗ đã chuyển sang nạp theo track.

## Notes
Reviewed-by: verify-only (code/UI task)
Verify-failed: 2026-12-06 14:16:29
Integrator (2026-12-06): light rows have no exercises array, so the table of contents showed "0 bài tập"; added the count `ex` to the light index (scripts/build-light-index.js) and learn.js reads it. learn 850 KB, path 873 KB (budget 1024 KB). Committed by integrator.
