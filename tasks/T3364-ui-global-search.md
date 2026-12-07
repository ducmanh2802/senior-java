# T3364 — Tìm kiếm toàn cục Ctrl+K (chỉ mục tải khi mở ô tìm)

Status: DONE
Agent: kilo
Owns: `scripts/build-search-index.js`, `js/data/search-index.js`, `js/core/search.js`, `css/search.css`, `js/core/data-manifest.js`, `scripts/validate.js`
After: T3363

Đọc AGENTS.md (mục 2, 3, 4, 7), docs/PERFORMANCE.md, `js/core/data-manifest.js`, phần nạp dữ liệu trong `js/core/app.js` (App.need, group, sự kiện 'datagroupload') và `scripts/build-light-index.js` (generator tương tự, có chế độ `--check`) trước khi làm.

## Có sẵn
- T3361 đã thêm vào header nút 🔍 có `data-open-search`, và thẻ `<script src="js/core/search.js">` (hiện chỉ là file giữ chỗ).
- Bản nháp generator chỉ mục: `logs/drafts/T3364-build-search-index.js`, do một agent trước viết, chưa ai kiểm tra. Chép vào `scripts/build-search-index.js` rồi đọc lại và sửa.

## Yêu cầu
1. **Generator** `scripts/build-search-index.js` ghi ra `js/data/search-index.js`:
   - `window.SEARCH_INDEX = {...}` dạng mảng gọn; đầu file có comment "GENERATED — do not edit".
   - Gồm: chữ câu hỏi (bỏ markup `{{ }}`, `**`), bài học (title, track), lab, algo (title, pattern), bug, bài system design, kịch bản SDLC, dự án. KHÔNG đưa đáp án vào.
   - In ra kích thước brotli (`zlib.brotliCompressSync`), mục tiêu ≤ khoảng 200 KB.
   - Có chế độ `--check`: exit 1 khi chỉ mục đã cũ.
2. **Nhóm dữ liệu** `search: ['search-index.js']` trong `js/core/data-manifest.js`: KHÔNG đưa vào prefetch hay route nào. Mở ô tìm lần đầu thì gọi `App.need(['search'])`, trong lúc chờ hiện "Đang tải chỉ mục…", lỗi thì có nút thử lại.
3. **`scripts/validate.js`**: chỉ mục cũ chỉ là CẢNH BÁO, không phải lỗi, và kèm lệnh build lại.
   - KHÔNG sửa `scripts/autopilot.sh`, `scripts/integrator-commit.sh`, `scripts/stamp-data-sha.sh`.
   - Integrator sẽ tự nối generator vào pipeline; ghi đề xuất vào Notes.
4. **Giao diện** `js/core/search.js` (nạp sớm nên phải nhẹ: trước lần mở đầu tiên chỉ gắn listener) và `css/search.css` (chèn `<link>` khi mở lần đầu, href tương đối để chạy được trên file://):
   - **Cách mở**: Ctrl+K / ⌘K; phím "/" khi không đang gõ; click vào `[data-open-search]` (listener uỷ quyền).
   - **Hộp thoại**: `role="dialog"`, `aria-modal`, ô nhập có label, placeholder "Tìm câu hỏi, bài học, lab, thuật toán…".
   - **So khớp**:
     - không phân biệt dấu (fold như `fold` trong `js/views/learn.js`);
     - mọi từ trong truy vấn đều phải khớp;
     - xếp hạng: khớp đầu tiêu đề > khớp đầu từ > khớp giữa chuỗi;
     - tô sáng từ khớp: gọi `App.esc` TRƯỚC rồi mới bọc thẻ.
   - **Kết quả**: nhóm theo loại, tối đa khoảng 8 mục mỗi loại, kèm "Xem thêm".
   - **Bàn phím**: ↑/↓ chọn, Enter mở, Esc đóng; đóng xong trả focus về nút đã mở.
   - **Ô tìm trống**: hiện các tìm kiếm gần đây (localStorage, bọc try/catch).
   - **Điện thoại**: ở 360px là sheet toàn màn hình.
   - **Hiệu năng**: chuỗi fold tính sẵn một lần, debounce khoảng 60ms.
5. **Đích của từng loại**:
   - câu hỏi → `#/bank/<topic>` (nếu bank chưa mở được đúng câu từ URL thì ghi đề xuất vào Notes, không sửa `bank.js`);
   - `#/learn/<id>`, `#/labs/<id>`, `#/algo/<id>`, `#/bugs/<id>`, `#/sd/<id>`, `#/sdlc/<id>`, `#/projects/<id>`: kiểm tra định dạng route trong từng view.
6. Chuỗi hiển thị qua `App.i18n.add` (vi/en). Màu chỉ dùng biến CSS.

## Luật
Chỉ sửa file trong Owns. Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node scripts/build-search-index.js`
- `node --check js/core/search.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes ghi kích thước chỉ mục (raw và brotli), số mục theo từng loại và đề xuất nối generator vào pipeline.

## Notes

- `scripts/build-search-index.js`: đã chép từ `logs/drafts/T3364-build-search-index.js`, xem lại và chạy được. Ghi `js/data/search-index.js` (window.SEARCH_INDEX, comment "GENERATED — do not edit"), có chế độ `--check`, in kích thước brotli. Không sửa `scripts/autopilot.sh`, `scripts/integrator-commit.sh`, `scripts/stamp-data-sha.sh` — đề xuất integrator nối generator vào pipeline sau mỗi lần push (giống build-light-index / build-related-index).
- `js/data/search-index.js`: 756.0 KB raw, 197.0 KB brotli (q11, dưới mục tiêu ~200 KB), tổng 4478 mục: q 3184, lesson 533, lab 253, algo 168, bug 56, sd 97, sdlc 12, project 18, glossary 109, company 48. Chỉ tiêu đề/văn bản câu hỏi, không có đáp án.
- `js/core/data-manifest.js`: nhóm `search: ['search-index.js']` đã có (không phải prefetch, không thuộc route nào); mở ô tìm lần đầu gọi `App.need(['search'])`, hiện "Đang tải chỉ mục…", lỗi có nút Thử lại.
- `scripts/validate.js`: chỉ mục cũ = CẢNH BÁO (không phải lỗi) kèm lệnh build lại — đã có, không sửa.
- `js/core/search.js`: viết lại đầy đủ — dialog `role="dialog"`/`aria-modal`, ô nhập label + placeholder; khớp không phân biệt dấu (fold), mọi từ phải khớp, xếp hạng đầu tiêu đề > đầu từ > chuỗi; tô sáng (`App.esc` trước, bọc `<mark>`); nhóm theo loại, tối đa 8 mỗi loại + "Xem thêm"; ↑/↓ chọn, Enter mở, Esc đóng, trả focus về nút mở; ô trống hiện tìm kiếm gần đây (localStorage, try/catch); debounce 60ms; sheet toàn màn hình ở ≤640px (360px); Ctrl+K / / / click `[data-open-search]` mở.
- `css/search.css`: mới tạo, selector `.search-*`, chỉ dùng biến CSS (dark mode tự hoạt động), responsive 360px.
- Đường dẫn đích: câu hỏi → `#/bank/<topic>` (bank chỉ nhận topic trong URL, không mở đúng câu từ URL — đề xuất không sửa `bank.js`); lesson/lab/algo/bug/sd/sdlc/project → `#/learn/<id>`, `#/labs/<id>`, `#/algo/<id>`, `#/bugs/<id>`, `#/sd/<id>`, `#/sdlc/<id>`, `#/projects/<id>`. glossary/company chưa có route riêng nên hiển thị nhưng không dẫn đi trang nào.
- Chuỗi hiển thị qua `App.i18n.add` (vi/en).
- Xác thực: `node scripts/build-search-index.js` OK, `node --check js/core/search.js` OK, `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo `path.js` / `related-index.js` là lỗi cũ, không do task này). Không commit (người tích hợp sẽ review).
Reviewed-by: verify-only (code/UI task)

- 2026-12-07 (integrator, QA trình duyệt): hộp tìm kiếm KHÔNG hiện (chỉ thấy nền mờ) vì buildDialogHtml() bọc thêm một .search-wrap bên trong root .search-wrap, mà search.css để .search-wrap opacity 0 khi không có .open. Đã bỏ lớp bọc thừa. Lần mở đầu (chỉ mục đang tải) ô nhập không được focus nên chữ gõ bị mất: giờ focus ngay khi mở.
