# T3359 — UI: lỗi nhỏ ở companies, algo, path, upwork, labs, projects, speak

Status: DONE
Agent: kilo
Owns: `js/views/companies.js`, `js/views/algo.js`, `css/views/path.css`, `css/views/upwork.css`, `css/views/labs.css`, `css/views/projects.css`, `css/views/speak.css`

Đọc AGENTS.md (mục 7) trước khi làm. Nguồn: audit giao diện 06/12.

## Lỗi cần sửa
1. `#/companies`: badge hiện "Thông: Trung bình" vì nhãn lấy chữ đầu tiên của câu `dataSource` (`js/views/companies.js` khoảng dòng 249). Dùng nhãn cố định "Độ tin cậy" (có bản tiếng Anh nếu view dùng `App.t`).
2. `#/algo`: header in số hai lần, "0/168 0 bài đã giải · 168 168 bài khớp bộ lọc" (`js/views/algo.js` khoảng dòng 270). Mỗi số chỉ hiện một lần.
3. `#/path`: chặng bị khoá dùng `opacity: .6` cho cả khối, nên badge "Chưa mở" và "Bài học 0/7 · Câu chốt 0/8" chỉ còn 2,3:1 (light) và 3,2:1 (dark) (`css/views/path.css` dòng ~56–57). Chỉ làm mờ số thứ tự chặng; chữ phải đạt ≥ 4,5:1.
4. Biến CSS không tồn tại:
   - `upwork.css:61`: `--danger` (nền trong suốt, chữ `#fff`, không thấy ở light mode)
   - `labs.css:81`: `--accent-contrast`
   - `labs.css:88`: `--code-bg-rgb`
   - `projects.css:33`: `--text-muted`

   Thay bằng token có thật ở đầu `css/base.css` (ví dụ `--bad`, `--muted`, `--code-bg`; đọc file để chọn đúng). Không hard-code màu.
5. `#/speak`: chip tự động (`speak.css:151`) và `.mic-btn.recording` có chữ trắng trên nền accent nhạt ở dark mode (khoảng 2,4–2,8:1). Dùng token đạt ≥ 4,5:1.
6. `#/labs`: `.lab-tabs` dính với `top: 0; z-index: 10`, chui dưới topbar. Đổi sang `top: var(--topbar-h)` (token có trong css/base.css từ 06/12) với nền đặc `var(--surface)`. Nhãn "TRẠNG THÁI" bị xuống hai dòng trên desktop: cho `white-space: nowrap`.

## Luật
- Chỉ sửa file trong Owns; selector CSS bắt đầu bằng `.view-<view>`, màu qua biến CSS.
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
`node --check js/views/companies.js js/views/algo.js`; `node scripts/validate.js` → OK. KHÔNG commit. Xong: `Status: DONE`, Notes ghi từng mục.

## Notes

1. `#/companies` — Thêm i18n key `companies.confidence` (vi: 'Độ tin cậy', en: 'Reliability') vào cả hai locale của `companies.js`. Thay `App.t('companies.dataSource').split(' ')[0]` (lấy từ đầu câu "Thông tin…" → "Thông") bằng `App.t('companies.confidence')` ở cả `renderList` (dòng 249) và `renderDetail` (dòng 354). Badge hiện "Độ tin cậy: Trung bình" / "Reliability: Medium".
2. `#/algo` — Xóa tiền tố `solved + '/' + all.length + ` và `list.length + ` thừa ở dòng 270, giữ nguyên `App.t('algo.solvedText', {n: solved})` / `App.t('algo.matchedText', {n: list.length})`. Header hiện "0 bài đã giải · 168 bài khớp bộ lọc", mỗi số chỉ xuất hiện một lần.
3. `#/path` — `path.css` dòng 56-57: chỉ giữ `.path-num` trong selector opacity `.6`, bỏ `.path-main` cho chữ khóa đạt ≥ 4,5:1.
4. Biến CSS không tồn tại:
   - `upwork.css:61`: `--danger` → `--bad`, `color: #fff` → `color: var(--surface)`.
   - `labs.css:81`: `--accent-contrast` → `--surface`.
   - `labs.css:88`: `rgba(var(--code-bg-rgb, 30, 30, 30), .8)` → `color-mix(in srgb, var(--code-bg) 80%, transparent)`.
   - `projects.css:33`: `--text-muted` → `--muted`.
5. `#/speak` — `speak.css`: `.chip[data-act="auto"].active` và `.mic-btn.recording` dùng `color: var(--surface)` thay cho `var(--accent-contrast, #fff)` / `var(--bad-contrast, #fff)`, đạt ≥ 4,5:1 cả hai chế độ.
6. `#/labs` — `lab-tabs` sticky dùng `top: var(--topbar-h)` thay `top: 0` (dòng 94), nền `var(--surface)` đã có. `.lab-chiplabel` thêm `white-space: nowrap` để nhãn "TRẠNG THÁI" không xuống hai dòng.

Verify: `node --check js/views/companies.js js/views/algo.js` → OK; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo path.js là tiền tồn, không liên quan). Không commit.
Reviewed-by: verify-only (code/UI task)
Verify-failed: 2026-12-06 13:38:52
Integrator (2026-12-06): verify failures came from other in-progress tasks (labs-incident.js, lessons flow); validate OK on HEAD + this task's files, browser smoke test at 360px passed. Committed by integrator.
