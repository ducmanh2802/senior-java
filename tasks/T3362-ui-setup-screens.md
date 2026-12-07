# T3362 — UI: màn thiết lập quiz/mock/algo vừa một màn hình + gộp pattern thuật toán

Status: DONE

Notes: Applied draft patch T3362-setup.patch. node --check and validate OK.
Agent: kilo
Owns: `js/views/quiz.js`, `css/views/quiz.css`, `js/views/mock.js`, `css/views/mock.css`, `js/views/algo.js`, `css/views/algo.css`

Đọc AGENTS.md (mục 2, 7) trước khi làm.

## Bản nháp có sẵn (làm tiếp, không làm lại từ đầu)
Một agent trước đã làm dở task này: `logs/drafts/T3362-setup.patch` (chưa ai kiểm tra, có thể đang sửa dở hàm thiết lập).
1. Áp bản nháp: `git apply logs/drafts/T3362-setup.patch`.
2. `node --check` từng file. Đọc lại diff, sửa chỗ dở dang, rồi làm nốt những mục còn thiếu.

## Yêu cầu
1. **Màn thiết lập** của `#/quiz`, `#/mock` và danh sách `#/algo` phải nằm gọn trong một màn hình 360×760. Sau T3361, header còn khoảng 48px và thanh tab đáy khoảng 56px, nên còn khoảng 650px dùng được. Hiện trên điện thoại, nút "Bắt đầu" của mock nằm ở khoảng 2700px.
   - Lựa chọn hay dùng để lên đầu: preset, chip chủ đề gọn kèm số câu.
   - Bộ lọc nâng cao cho vào `<details>` "Tuỳ chọn nâng cao"; dòng summary hiện lựa chọn hiện tại.
   - Thanh hành động dính đáy chứa nút chính "Bắt đầu" và một dòng tóm tắt, ví dụ "20 câu · 3 chủ đề · Senior":
     - `position: sticky; bottom: var(--tabbar-h, 0px)`, nền `var(--surface)`, viền trên;
     - không che nội dung: thêm padding-bottom tương ứng.
   - Giữ nguyên mọi chức năng, giá trị mặc định và lựa chọn đã lưu (các key localStorage).
2. **Gộp pattern thuật toán.** `js/data/algo.js` có khoảng 70 chuỗi `pattern` khác nhau (khác hoa/thường, khác cách viết, dạng ghép như "Sliding Window + HashMap"). Gộp về khoảng 15 nhóm chuẩn ngay trong VIEW `js/views/algo.js`:
   - Hàm `canonicalPattern(raw)` dùng bảng ánh xạ, cộng tìm theo từ khoá khi không có trong bảng.
   - Chip lọc hiện các nhóm chuẩn kèm số bài.
   - Trang chi tiết bài vẫn hiện chuỗi pattern gốc.
   - KHÔNG sửa `js/data/algo.js`. Hầu như không bài nào được rơi vào nhóm "Khác".
3. Nếu `js/views/mock.js` (vòng coding) có bộ lọc theo pattern thì dùng cùng cách gộp nhóm.

## Luật
- Không framework, chỉ classic script. Màu chỉ dùng biến CSS. Mỗi selector bắt đầu bằng `.view-<view>`.
- Chỉ sửa file trong Owns. Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/views/quiz.js js/views/mock.js js/views/algo.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes ghi bảng ánh xạ pattern (gốc → nhóm, số bài mỗi nhóm) và các thay đổi trên từng màn.

## Notes
Reviewed-by: verify-only (code/UI task)

- 2026-12-07 (integrator, QA trình duyệt): mock.css chưa có style cho màn thiết lập mới (bản nháp không có mock.css). Ở 360px nút "Bắt đầu phỏng vấn" bị thanh tab che, chữ dính nhau ("nâng cao7 chủ đề"). Thêm khối setup theo mẫu quiz.css (thanh dính bottom: var(--tabbar-h)). Sửa luôn @media thiếu dấu } từ commit 57e0e5df (mọi rule phiên mock chỉ áp dụng ở ≤640px).
