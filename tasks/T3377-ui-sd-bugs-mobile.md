# T3377 — #/sd và #/bugs trên điện thoại: bộ lọc gập lại, danh sách phân trang

Status: TODO
Agent: kilo
Owns: `js/views/sd.js`, `css/views/sd.css`, `js/views/bugs.js`, `css/views/bugs.css`

Đọc AGENTS.md (mục 2, 7) trước khi làm, rồi đọc cách T3371 làm cho #/labs (`js/views/labs.js`, `css/views/labs.css`): `<details>` "Bộ lọc khác" có dòng tóm tắt, hàng chip vuốt ngang, nút "Xem thêm (còn N)". Làm theo đúng mẫu đó.

## Bối cảnh (integrator QA 07/12, 360×800)
- **#/sd**:
  - 3 hàng chip lọc (nhóm, level, trạng thái) chiếm nửa màn hình đầu;
  - 97 đề render hết một lúc, trang cao 27.000 px.
- **#/bugs**:
  - card "Cách làm" dài, đẩy danh sách xuống dưới màn hình đầu;
  - 56 bài render hết, trang cao 13.000 px.

## Việc cần làm
1. **#/sd**:
   - Hàng chip nhóm để lộ. Ở ≤ 640px nó là MỘT dòng vuốt ngang.
   - Level và trạng thái gập trong `<details>` "Bộ lọc khác"; summary là lựa chọn hiện tại (ví dụ "Mọi level · Chưa làm").
2. **#/bugs**:
   - Card "Cách làm" gập thành `<details>`: mặc định mở khi chưa sửa bài nào, đóng khi đã sửa ≥ 1 bài.
   - Thanh tiến độ "Đã sửa x/56" vẫn hiện bên ngoài.
3. **Phân trang** cho cả hai danh sách:
   - render tối đa 20 mục; cuối danh sách có nút "Xem thêm (còn N)";
   - đổi bộ lọc thì quay về trang đầu;
   - số đếm "97/97 đề", "56/56 bài" vẫn đúng theo bộ lọc.
4. Giữ nguyên:
   - deep link `#/sd/<id>`, `#/bugs/<id>`;
   - lựa chọn lọc đang được lưu (nếu view đang lưu);
   - các phím tắt hiện có.
5. Màn hình đầu ở 360×800 phải thấy ít nhất 1 đề/bài. Chuỗi giao diện mới thêm cả bản tiếng Anh nếu view có bảng i18n.

## Luật
- Chỉ sửa file trong Owns. Selector CSS bắt đầu bằng `.view-sd` / `.view-bugs`. Màu chỉ dùng biến CSS.
- Responsive tới 360px, không tràn ngang. Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/views/sd.js js/views/bugs.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes mô tả bố cục mới ở 360px và desktop.

## Notes
