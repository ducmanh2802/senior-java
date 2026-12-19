# T4074 — #/sim: sửa giao diện mobile + chip liên quan + ô "Liên hệ phỏng vấn"

Status: TODO
Agent: kilo
Owns: `js/views/sim.js`, `css/views/sim.css`

## Lỗi thấy khi test thật (integrator, 360px, dark mode)
1. **Tràn ngang ở 360px**: trang rộng ~850px. Bảng tiến trình (ô input quá rộng), Gantt, bảng chỉ số kéo cả trang. Sửa: `.sim-layout` 1 cột dưới 720px, input số `width: 4.5rem`, bảng/SVG bọc trong khung `overflow-x: auto` (chỉ khung đó cuộn, không phải trang). Kiểm cả 6 mô phỏng (cpu-sched, race, paging, deadlock, tcp, gc).
2. **Chip "Liên hệ phỏng vấn" hiện id thô** (`concurrency-001`…): hiện câu hỏi rút gọn (~60 ký tự) lấy từ light index (`App.lite`/`App.questions()`), link `#/bank/<topic>` mở đúng câu; id không tồn tại thì bỏ.
3. **Thiếu nội dung "Liên hệ phỏng vấn"**: mỗi mô phỏng phải có 2–4 gạch đầu dòng nối cơ chế với câu hỏi phỏng vấn Java (theo đặc tả T4027–T4031), không chỉ có chip.
4. **Chữ trong Gantt quá nhỏ** (nhãn trục/thời lượng ~6px): `font-size` ≥ 11px trên SVG (tính theo viewBox), nhãn trục thưa lại khi nhiều mốc.
5. Mô phỏng `paging` không có nút Play/Step/Reset chung như mô phỏng khác: dùng thanh điều khiển chung.

## Lưu ý
- KHÔNG tạo file mới ngoài phần Owns (bài trước tạo `js/core/simcore.js` ngoài Owns nên không được commit và cả view bị lỗi). SimCore nằm ở đầu `js/views/sim.js`.
- Mỗi hàm mount phải gọi `render()` lần đầu trước `return cleanup`.
- Chạy `node --check js/views/sim.js`, `node scripts/test-sim.js`, `node scripts/validate.js`, `node scripts/check-owned.js tasks/T4074-sim-polish.md`.

## Notes
