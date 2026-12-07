# T3379 — #/projects: bỏ nhãn lọc bị lặp, card danh sách gọn lại, phân trang

Status: DONE
Agent: kilo
Owns: `js/views/projects.js`, `css/views/projects.css`
After: T3335

Đọc AGENTS.md (mục 2, 7) trước khi làm, rồi đọc phần ghi chú của T3335 (thanh tab, làm trước task này) và cách T3371 phân trang #/labs (`js/views/labs.js`).

## Bối cảnh (integrator QA 07/12, 360×800)
- Chữ "Lọc theo kỹ năng" xuất hiện 2 lần:
  - một dòng chữ mờ căn phải cạnh tiêu đề "Pet project";
  - nhãn ngay trên ô chọn.
- Mỗi card trong danh sách hiện nguyên đoạn mô tả dài (8–10 dòng ở 360px). Trang cao 14.000 px.

## Việc cần làm
1. Bỏ dòng "Lọc theo kỹ năng" thừa cạnh tiêu đề. Giữ nhãn gắn với ô chọn (`<label for>`).
2. Card trong danh sách:
   - mô tả cắt còn 3 dòng (`-webkit-line-clamp` + `line-clamp`);
   - giữ tiêu đề, level, tiến độ, tối đa 6 chip kỹ năng (thừa thì hiện "+N");
   - mô tả đầy đủ chỉ hiện ở trang chi tiết dự án.
3. **Phân trang**:
   - tối đa 12 dự án; cuối danh sách có nút "Xem thêm (còn N)";
   - đổi bộ lọc kỹ năng thì quay về trang đầu.
4. Giữ nguyên:
   - deep link tới trang chi tiết dự án;
   - tiến độ mốc;
   - bộ lọc đang lưu (nếu có);
   - thanh tab của T3335.

## Luật
- Chỉ sửa file trong Owns. Selector CSS bắt đầu bằng `.view-projects`. Màu chỉ dùng biến CSS.
- Responsive tới 360px, không tràn ngang. Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/views/projects.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes mô tả bố cục mới ở 360px và desktop.

## Notes
- Bỏ dòng "Lọc theo kỹ năng" thừa cạnh tiêu đề, giữ label for select.
- Card: mô tả clamp 3 dòng, tối đa 6 chip kỹ năng + "+N".
- Phân trang 12 dự án, nút "Xem thêm (còn N)", đổi filter reset về trang đầu; filter lưu localStorage.
- CSS `.pr-card-desc` line-clamp; `.pr-more` căn giữa.
Reviewed-by: verify-only (code/UI task)
