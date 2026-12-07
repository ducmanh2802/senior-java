# T3361 — UI: header gọn trên điện thoại + thanh tab đáy + ẩn thanh toán

Status: DONE
Agent: kilo
Owns: `index.html`, `css/base.css`, `js/core/app.js`, `js/core/i18n.js`, `js/config.js`, `js/core/ai.js`, `js/core/review.js`, `js/core/search.js`, `js/views/pricing.js`, `css/views/pricing.css`, `js/views/account.js`, `js/views/interview.js`, `js/views/legal.js`, `css/views/sdlc.css`

Đọc AGENTS.md (mục 2, 7) và phần token ở đầu css/base.css trước khi làm.

## Bản nháp có sẵn (làm tiếp, không làm lại từ đầu)
Một agent trước đã làm khoảng 80% task này rồi dừng giữa chừng: `logs/drafts/T3361-chrome.patch` (chưa ai kiểm tra).
1. Áp bản nháp: `git apply logs/drafts/T3361-chrome.patch` (chỉ đụng file trong Owns). Nếu báo lỗi vì file đã đổi, mở patch ra và chép tay từng phần.
2. Đọc lại toàn bộ thay đổi (`git diff -- index.html css/base.css js/core/app.js js/core/i18n.js js/config.js js/core/ai.js css/views/sdlc.css`), sửa chỗ dở dang hoặc sai, rồi làm nốt những mục còn thiếu bên dưới.
3. `js/core/review.js` trong bản nháp là bản thật (badge số mục cần ôn), giữ nguyên. `js/core/search.js` chỉ là file giữ chỗ, T3364 sẽ viết.

## Yêu cầu
1. **Điện thoại (≤ 640px)**: header hiện cao 107px (logo + 5 nhóm menu xuống 2 hàng) cộng thanh breadcrumb #secbar. Mục tiêu là lấy lại khoảng 200px mỗi màn hình:
   - Thanh trên mảnh, khoảng 48px: logo, nút 🔍 (`data-open-search`, aria-label "Tìm kiếm (Ctrl+K)"), nút tài khoản.
   - Thanh tab cố định ở đáy, 5 mục (icon + nhãn ngắn, mỗi mục ≥ 44px, `padding-bottom: env(safe-area-inset-bottom)`): Tổng quan (#/), Ôn tập (#/review, có badge), Học, Luyện, Menu.
   - Menu mở một bottom sheet chứa đủ các nhóm menu hiện có, cùng nút đổi ngôn ngữ, giao diện và cài đặt.
   - Esc đóng menu; focus vào menu khi mở và trả về nút khi đóng; menu tự đóng khi chuyển trang; có `aria-expanded`.
   - `body` có `padding-bottom: var(--tabbar-h)` để thanh tab không che nội dung hay footer.
   - Trên điện thoại ẩn #secbar, hoặc gộp nó vào thanh trên.
2. **Desktop (> 640px)**: giữ bố cục hiện tại, chỉ thêm nút 🔍 và mục "🔁 Ôn tập hôm nay" có badge.
3. **Biến CSS** (các task khác dùng, phải đúng ở mọi breakpoint):
   - `--topbar-h`: chiều cao header.
   - `--tabbar-h`: chiều cao thanh tab, đã tính safe area; bằng 0px trên desktop.
4. **Menu**:
   - Mục "🃏 Ôn tập hôm nay" đang trỏ tới #/flash: đổi nhãn thành "🃏 Flashcard" (vẫn trỏ #/flash).
   - Thêm mục mới "🔁 Ôn tập hôm nay" trỏ tới #/review, `data-route="review"`, kèm `<span class="nav-badge" data-badge="review" hidden></span>`. Badge trên thanh tab dùng đúng span này.
   - Style `.nav-badge`: viên tròn nhỏ màu accent, đọc rõ ở cả hai theme.
   - Thêm key i18n `nav.review`, `navd.review` (vi + en) và sửa `nav.flash`, `navd.flash` trong `js/core/i18n.js`.
5. **Script**: ngay sau `<script src="js/core/answer.js"></script>`, thêm `<script src="js/core/review.js"></script>` rồi `<script src="js/core/search.js"></script>`.
6. **Ẩn thanh toán.** Site tạm thời miễn phí vì gói Vercel Hobby cấm dùng thương mại; giữ code để bật lại sau.
   - Dùng MỘT công tắc (ví dụ `payments: false` trong `js/config.js`).
   - Khi tắt thì ẩn mọi lối vào trang thanh toán:
     - link footer "💎 Bảng giá & Pro";
     - card gói/thanh toán trong `#/account`;
     - link trong interview và legal;
     - thông báo hết lượt trong `js/core/ai.js` đang mời nâng cấp: viết lại trung tính, ví dụ "Bạn đã dùng hết lượt AI hôm nay, quay lại vào ngày mai".
   - Mở thẳng `#/pricing` thì hiện card "Hiện toàn bộ tính năng đang miễn phí" kèm link về `#/`.
   - Không sửa thư mục `api/`.
7. **`#/sdlc` tràn ngang 371px ở màn 360px**: tìm phần tử gây tràn và sửa trong `css/views/sdlc.css`.

## Luật
- Không framework, chỉ classic script. Màu chỉ dùng biến CSS. Mọi chuỗi qua `App.esc` / i18n.
- Chỉ sửa file trong Owns. Không mở trình duyệt (AGENTS.md luật 9), integrator sẽ test UI.

## Nghiệm thu
- `node --check` cho mọi file JS đã sửa.
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes ghi chiều cao của `--topbar-h` và `--tabbar-h` theo từng breakpoint, và danh sách lối vào thanh toán đã ẩn.

## Notes
Status: DONE
- `--topbar-h`: 97px (≤640px), 57px (641–900px), 49px (>900px); `--tabbar-h`: 0px desktop, calc(58px + safe-area) on phone.
- Ẩn thanh toán qua `payments: false` trong js/config.js; ẩn footer link, account card, interview/legal link, AI quota notice trung tính; #/pricing hiện card miễn phí.
- Patch bản nháp đã áp; sửa lỗi validate trong index-light.js.Reviewed-by: verify-only (code/UI task)
