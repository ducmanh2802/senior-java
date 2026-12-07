# T3369 — Tìm kiếm Ctrl+K: file nạp sớm chỉ còn phần mồi (≤ 3 KB) + sửa giao diện

Status: DONE
Agent: kilo
Owns: `js/core/search.js`, `js/core/search-ui.js`, `css/search.css`

Đọc AGENTS.md (mục 2, 5, 7), docs/PERFORMANCE.md, `js/core/search.js`, `css/search.css` và ghi chú của `tasks/T3364-ui-global-search.md` trước khi làm.

## Bối cảnh
`node scripts/check-budget.js` báo lỗi `eager payload 448 KB > budget 410 KB`. Một nguyên nhân là `js/core/search.js` (23 KB) nạp sớm trên mọi trang, trong khi T3364 yêu cầu: trước lần mở đầu tiên file này chỉ gắn listener.

## Việc cần làm
1. **Tách file**:
   - `js/core/search.js` (vẫn là thẻ `<script>` trong index.html, không đổi index.html) chỉ còn phần mồi, mục tiêu ≤ 3 KB:
     - gắn listener Ctrl+K / ⌘K, phím "/" khi không đang gõ, click `[data-open-search]`;
     - lần mở đầu: chèn `<script src="js/core/search-ui.js">` (href tương đối để chạy được trên file://), chờ file nạp xong rồi mở hộp thoại;
     - lỗi nạp file: báo lỗi thân thiện, cho thử lại.
   - Toàn bộ giao diện, so khớp, recent searches chuyển sang `js/core/search-ui.js` (file mới, KHÔNG thêm vào index.html).
   - Phím tắt bấm trong lúc đang nạp không được mất: mở hộp thoại ngay khi file nạp xong, ô nhập được focus.
2. **Sửa giao diện** (integrator QA 07/12, xem ảnh mô tả trong Notes của T3364):
   - Có 2 nút xoá trong ô nhập: nút ✕ tự vẽ và nút cancel mặc định của `input[type=search]`. Ẩn nút mặc định (`::-webkit-search-cancel-button`) hoặc đổi sang `type="text"` + `enterkeyhint="search"`.
   - Nút đóng ✕ đang nằm ở góc trên trái MÀN HÌNH, ngoài hộp. Đưa vào đầu hộp (`.search-head`), bên phải.
     - Trên điện thoại (sheet toàn màn hình) giữ ở góc phải thanh đầu.
   - Tiêu đề "Tìm kiếm" và label "Tìm kiếm" của ô nhập bị lặp. Label chuyển thành visually-hidden (vẫn có cho screen reader).
   - Dòng gợi ý phím "↑↓ chọn · Enter mở · Esc đóng" ẩn trên màn cảm ứng (`@media (hover: none)`).
   - Dòng phụ của kết quả ghi "Level Senior". Dùng `App.LEVELS[level]` ("Senior", "Middle"…), không ghép chữ "Level".
   - Tiêu đề nhóm ("Câu hỏi (35)") đang sát mép trái hộp. Thêm padding ngang cho thẳng hàng với các mục.

## Luật
- Chỉ sửa file trong Owns. Màu chỉ dùng biến CSS. Không mở trình duyệt (AGENTS.md luật 9).
- Giữ nguyên hành vi đã có: không dấu, mọi từ phải khớp, nhóm theo loại, "Xem thêm", ↑/↓/Enter/Esc, trả focus về nút đã mở, sheet toàn màn hình ở 360px.

## Nghiệm thu
- `node --check js/core/search.js js/core/search-ui.js`
- `node scripts/check-budget.js`: phần eager giảm ít nhất 18 KB so với 448 KB (ghi số trước/sau vào Notes).
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes ghi kích thước hai file.

## Notes

## Notes
- js/core/search.js: 1685 bytes (stub, lazy loads search-ui.js).
- js/core/search-ui.js: 24126 bytes (full UI).
- Eager payload: 448 KB -> 427 KB (giảm 21 KB), đạt yêu cầu ≥18 KB.
- CSS fixes: ẩn default cancel button, close button trong .search-head, label sr-only, kbd hidden on touch, level dùng App.LEVELS, group label padding 12px.
Reviewed-by: verify-only (code/UI task)
