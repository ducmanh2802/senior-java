# T3354 — Dung lượng: #/labs chỉ nạp file của category đang mở

Status: TODO
Agent: kilo
Owns: `js/views/labs.js`, `js/core/data-manifest.js`, `scripts/check-budget.js`
After: T3353

Đọc AGENTS.md (mục 10, Debug lab) và docs/PERFORMANCE.md trước khi làm.

## Vấn đề
Route `#/labs` chờ cả nhóm `labs` (`labs-thread.js`, `labs-gc.js`, `labs-sql.js`, `labs-incident.js`: 3,8 MB raw, khoảng 0,9 MB brotli tính cả các nhóm đi kèm) trước khi render, kể cả khi chỉ xem danh sách hoặc mở một bài. `js/views/labs.js` đọc thẳng `window.LABS` (dòng ~201).

Light index đã có lab: `window.DATA_INDEX.labs` là mảng `[id, category, title, level]` (251 bài); `App.lite('labs')` trả về dạng object khi nhóm chưa nạp (đọc `App.lite` trong js/core/app.js để biết đúng tên trường).

## Việc cần làm
1. `js/core/data-manifest.js`: thêm nhóm theo file cho lab, giống `q:` / `l:`: `M.groups.labs.forEach(f => { M.groups['lab:' + f] = [f]; });`. Trong `needsFor`, khi `view === 'labs'` và có `param` dạng `lab-<category>-NNN` thì trả về `['lab:labs-<category>.js', 'index', 'glossary', 'related']` (chỉ khi nhóm đó tồn tại). Sửa `routes.labs` (danh sách) thành `['index']`.
2. `js/views/labs.js`:
   - Danh sách và bộ lọc dùng `App.lite('labs')`.
   - Trang một bài: nội dung đầy đủ đã có vì route nạp `lab:<file>`. Kiểm tra mọi chỗ còn đọc `window.LABS` cho đúng trường hợp (ví dụ link bài trước/sau trong cùng category vẫn chạy).
   - Chỗ nào cần dữ liệu của category khác thì nạp khi bấm (`App.need(['lab:<file>'])`), có "Đang tải…" và xử lý lỗi.
3. `scripts/check-budget.js`: ngân sách `labs` (danh sách) ≤ 800 KB; thêm kiểm tra mỗi `#/labs/<id>` (lab:<file> + index + glossary + related) ≤ 2 MB, giống phần "Per track" của bài học.

## Luật
- Không sửa file ngoài Owns. Cần thêm trường vào light index thì ghi đề xuất vào Notes, KHÔNG tự sửa `scripts/build-light-index.js`.
- Giữ nguyên giao diện và hành vi chấm bài (AI chỉ gọi khi người dùng bấm).
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
`node --check js/views/labs.js js/core/data-manifest.js`; `node scripts/check-budget.js` OK với ngân sách mới; `node scripts/validate.js` → OK. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi số đo trước/sau.

## Notes
