# T3370 — Đưa path.js và roadmap.js ra khỏi phần nạp sớm (eager ≤ 410 KB)

Status: TODO
Agent: kilo
Owns: `js/core/data-manifest.js`, `scripts/check-budget.js`, `js/views/dashboard.js`, `js/views/path.js`, `js/views/roadmap.js`, `js/views/assess.js`, `js/core/i18n.js`
After: T3369

Đọc AGENTS.md (mục 2, 3, 7), docs/PERFORMANCE.md, `js/core/data-manifest.js` và phần nạp dữ liệu trong `js/core/app.js` (App.need, App.hasData, group, route, sự kiện `datagroupload`) trước khi làm.

## Bối cảnh
- `node scripts/check-budget.js` báo `eager payload 448 KB > budget 410 KB`.
- `DATA_MANIFEST.eager` đang nạp `js/data/path.js` (60 KB) và `js/data/roadmap.js` (26 KB) trên MỌI trang, nhưng chỉ có 4 view dùng: dashboard, path, roadmap, assess.
- `js/core/i18n.js` cũng tham chiếu `window.ROADMAP` / `window.PATH`: đọc kỹ xem nó làm gì (bản dịch tiếng Anh?).

## Việc cần làm
1. Trong `js/core/data-manifest.js`:
   - bỏ `roadmap.js` và `path.js` khỏi `eager`;
   - tạo group riêng (ví dụ `roadmapdata: ['roadmap.js']`, `pathdata: ['path.js']`);
   - thêm hai group đó vào `routes` của dashboard, path, roadmap, assess (route nào cần group nào thì đúng group đó).
2. Các view trên vẫn chạy đúng khi dữ liệu nạp sau.
   - Router đã chờ group của route trước khi render.
   - Kiểm tra mọi chỗ đọc `window.ROADMAP` / `window.PATH` ở ngoài route (ví dụ i18n.js, badge, widget dashboard) và xử lý khi dữ liệu chưa có.
   - Nếu cần dịch lại sau khi nạp thì nghe `datagroupload`.
3. `scripts/check-budget.js`: giữ budget eager 410 KB. Nếu budget route dashboard (1500 KB) bị ảnh hưởng thì ghi số đo vào Notes, KHÔNG nâng budget.
4. `file://` vẫn phải chạy (không dùng fetch, không ES module).

## Luật
- Chỉ sửa file trong Owns. Không mở trình duyệt (AGENTS.md luật 9).
- Không đổi nội dung `js/data/path.js` / `js/data/roadmap.js` (task khác đang thêm bài học vào path.js).

## Nghiệm thu
- `node --check` cho mọi file đã sửa.
- `node scripts/check-budget.js` không còn lỗi eager.
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes ghi eager trước/sau và danh sách chỗ đã sửa để chờ dữ liệu.

## Notes
