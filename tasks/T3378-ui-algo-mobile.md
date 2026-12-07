# T3378 — #/algo trên điện thoại: chip pattern một dòng vuốt ngang, danh sách phân trang

Status: TODO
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
