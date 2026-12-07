# T3365 — Chế độ đọc cho đáp án dài: mục lục dính + chỉ xem Tóm tắt và Trả lời mẫu

Status: DONE
Agent: kilo
Owns: `js/core/answer.js`, `css/base.css`
After: T3361

Đọc AGENTS.md (mục 2, 5, 7) và `js/core/answer.js` (App.ui.answer) trước khi làm.

## Bản nháp có sẵn (làm tiếp, không làm lại từ đầu)
Một agent trước đã làm gần xong (unit check đã qua, chưa test giao diện): `logs/drafts/T3365-reader.patch` (chưa ai kiểm tra).
1. Áp bản nháp: `git apply logs/drafts/T3365-reader.patch`. T3361 cũng sửa `css/base.css`, nên nếu báo lỗi ở file này thì chép tay phần CSS của patch vào khối "visual model answer: App.ui.answer".
2. Đọc lại diff, sửa chỗ dở dang, rồi rà từng yêu cầu bên dưới.

## Yêu cầu
1. **Mục lục mini dính** cho đáp án dài (≥ 4 mục `###` hoặc ≥ 3000 ký tự):
   - chip cho từng mục (icon + tiêu đề ngắn, cắt bằng dấu …);
   - dính ngay dưới header (`top: var(--topbar-h)`); cuộn ngang trên điện thoại mà trang không tràn;
   - tô sáng mục đang xem (IntersectionObserver); bấm chip thì cuộn tới mục đó, mục đang gập thì mở ra;
   - nhiều đáp án mở cùng trang (bank) vẫn chạy đúng vì mọi thứ gắn theo từng khung đáp án; observer phải được ngắt khi khung bị gỡ khỏi DOM.
2. **Nút bật/tắt "🎯 Chỉ xem Tóm tắt + Trả lời mẫu"** (en: "🎯 Summary + sample answer only"):
   - giữ lại card Tóm tắt, mục "### Trả lời mẫu…" (kể cả biến thể tiếng Anh "Sample answer") và khối "> Senior tip" ở cuối; ẩn các mục còn lại;
   - đáp án không có mục trả lời mẫu thì không hiện nút;
   - nhớ lựa chọn trong localStorage (bọc try/catch); có `aria-pressed`;
   - chọn một cách xử lý đơn giản khi đang ở chế độ "📖 Học từng bước" và ghi vào Notes.
3. **Dễ đọc**:
   - chữ đáp án rộng tối đa khoảng 72ch trên màn rộng;
   - code, bảng và sơ đồ vẫn dùng hết chiều ngang và cuộn ngang bên trong;
   - line-height khoảng 1.65; không vỡ ở 360px.
4. Xử lý sự kiện vẫn uỷ quyền qua một listener trên document như file đang làm. Không sửa `App.md` hay các view.

## Luật
- Trong `css/base.css` CHỈ sửa khối "visual model answer: App.ui.answer"; phần còn lại thuộc T3361.
- Màu chỉ dùng biến CSS; tôn trọng `prefers-reduced-motion`.
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/core/answer.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes ghi ngưỡng đã chọn và cách chạy cùng chế độ học từng bước.

## Notes

- Áp dụng bản nháp `logs/drafts/T3365-reader.patch` (answer.js + css/base.css). validate OK.
- Ngưỡng TOC: ≥ 4 mục ### hoặc ≥ 3000 ký tự.
- Chế độ "📖 Học từng bước" và "🎯 Chỉ xem Tóm tắt + Trả lời mẫu" loại trừ nhau: bật step mode thì tắt focus mode (và ngược lại); focus mode chỉ tác dụng khi không ở step mode.
Reviewed-by: verify-only (code/UI task)

- 2026-12-07 (integrator, QA trình duyệt): trong #/bank mọi nút của đáp án (chip mục lục, 🎯, Học từng bước, Thu gọn) không chạy: khung .ans mang thuộc tính data-toc, mà bank.js đã có handler cho [data-toc] gọi preventDefault + stopPropagation. Đổi thành data-ans-has-toc (answer.js, base.css). bank.js bỏ khối "Mục lục" cũ khi App.ui.answer có (trùng với chip mục lục).
