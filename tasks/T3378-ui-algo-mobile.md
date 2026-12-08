# T3378 — #/algo trên điện thoại: chip pattern một dòng vuốt ngang, danh sách phân trang

Status: TODO
Notes: Mobile (≤640px): pattern chip row horizontal scroll with active chip scrolled into view; difficulty/status filters in <details> "Bộ lọc khác" with summary; pagination 30 with "Xem thêm (còn N)"; search/filter resets page. Desktop keeps layout plus pagination.
Agent: kilo
Owns: `js/views/algo.js`, `css/views/algo.css`

Đọc AGENTS.md (mục 2, 7) trước khi làm, rồi đọc cách T3371 làm cho #/labs (`js/views/labs.js`, `css/views/labs.css`): hàng chip vuốt ngang, `<details>` "Bộ lọc khác" có dòng tóm tắt, nút "Xem thêm (còn N)". Làm theo đúng mẫu đó.

## Bối cảnh (integrator QA 07/12, 360×800)
- Ô tìm kiếm + 15 chip pattern (có số đếm) xếp thành 7 dòng: màn hình đầu không thấy bài nào.
- 168 bài render hết một lúc, trang cao 20.000 px.

## Việc cần làm
1. Ở ≤ 640px:
   - ô tìm kiếm để lộ;
   - chip pattern là MỘT dòng vuốt ngang, chip đang chọn tự cuộn vào tầm nhìn.
2. Các bộ lọc còn lại (độ khó, trạng thái… nếu có) gập trong `<details>` "Bộ lọc khác"; summary là lựa chọn hiện tại.
3. **Phân trang** danh sách bài:
   - render tối đa 30 mục; cuối danh sách có nút "Xem thêm (còn N)";
   - tìm/lọc thì quay về trang đầu;
   - số đếm "0/168 bài đã giải" và số trên chip vẫn đúng.
4. Desktop giữ bố cục hiện tại; chỉ thêm phân trang.
5. Giữ nguyên:
   - deep link `#/algo/<id>`;
   - editor, timer, chạy test và AI review trong trang bài;
   - phím tắt hiện có.
6. Màn hình đầu ở 360×800 phải thấy ít nhất 1 bài.

## Luật
- Chỉ sửa file trong Owns. Selector CSS bắt đầu bằng `.view-algo`. Màu chỉ dùng biến CSS.
- Responsive tới 360px, không tràn ngang. Không mở trình duyệt (AGENTS.md luật 9).
- Không bấm/gọi AI (mỗi lần gọi tốn tiền).

## Nghiệm thu
- `node --check js/views/algo.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes mô tả bố cục mới ở 360px và desktop.

## Notes
Reviewed-by: verify-only (code/UI task)
- Integrator 08/12: verify fail cũ do labs-gc.js (đã sửa ở T3386); gỡ Verify-failed để autopilot verify lại.
- Integrator 08/12 22:40: verify lại vẫn FAIL vì lỗi THẬT của task này: `Smoke: [#/algo @360px] horizontal overflow 2062px` (trang rộng 2062px ở màn 360px).
  Gần như chắc do hàng chip pattern "vuốt ngang": hàng chip rộng ~2000px nhưng phần tử cha không giới hạn bề ngang, nên cả trang bị kéo rộng.
  Sửa: phần tử cuộn ngang cần `overflow-x: auto; max-width: 100%;` và MỌI cha là flex/grid item phải có `min-width: 0` (mặc định `min-width: auto` làm item giãn theo nội dung).
  KHÔNG chạy smoke/trình duyệt (AGENTS.md luật 9): rà CSS/HTML để mọi phần tử ≤ 100% bề ngang ở 360px; autopilot sẽ chạy smoke khi verify. Giữ nguyên các thay đổi khác đã làm.
