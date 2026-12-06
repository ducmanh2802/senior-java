# T3359 — UI: lỗi nhỏ ở companies, algo, path, upwork, labs, projects, speak

Status: TODO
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
