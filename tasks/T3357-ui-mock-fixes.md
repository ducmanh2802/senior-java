# T3357 — UI #/mock: "[object Object]" khi đang thi, header dính, nút Bắt đầu trên mobile

Status: TODO
Agent: kilo
Owns: `js/views/mock.js`, `css/views/mock.css`

Đọc AGENTS.md (mục 7) trước khi làm. Nguồn: audit giao diện 06/12.

## Lỗi cần sửa
1. **P1 — khi đang phỏng vấn thử, badge bước hiện "[object Object]" và nhãn đồng hồ hiện "[object Object] 0:04".** `mock.js` có hàm `t()` cục bộ không nhận tham số, trả về cả bảng chuỗi. Các dòng khoảng 426, 450, 453, 764 gọi `t('mock.stepQ')`, `t('mock.elapsed')`. Sửa thành `App.t(key)` (hoặc tra đúng key trong bảng). Khi gán `textContent` thì không bọc `App.esc`. Grep cả file để không sót chỗ nào gọi `t('…')`.
2. Header dính `.mock-head` đang dùng `top: 62px`, nhưng topbar cao 57px trên desktop và 107px trên mobile. Dùng `top: var(--topbar-h)` (token có trong css/base.css từ 06/12) và nền đặc `var(--surface)` (hiện 92% trong suốt nên chữ bên dưới lộ qua).
3. Mobile: nút "Bắt đầu" của màn thiết lập nằm ở khoảng 2700px, phải cuộn hơn 3 màn hình. Ở ≤ 640px, làm nút này dính đáy màn hình (`position: sticky; bottom: 0`) hoặc đưa lên trên các bộ lọc. Không được che mất nội dung cuối trang.

## Luật
- Chỉ sửa file trong Owns; selector CSS bắt đầu bằng `.view-mock`, màu qua biến CSS.
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
`node --check js/views/mock.js`; `node scripts/validate.js` → OK. KHÔNG commit. Xong: `Status: DONE`, Notes ghi các dòng đã sửa.

## Notes
