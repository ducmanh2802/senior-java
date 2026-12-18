# T4027 — View #/sim: mô phỏng OS tương tác (khung + CPU scheduling + race condition)

Status: DONE
Agent: kilo
Owns: `js/views/sim.js`, `css/views/sim.css`, `scripts/test-sim.js`, `js/core/data-manifest.js`, `index.html`, `js/core/i18n.js`

## Mục tiêu
Một màn hình mô phỏng cơ chế hệ điều hành bằng **SVG 2D tương tác** (không 3D, không thư viện ngoài), có nút Play / Step / Reset, giúp người học *thấy* cơ chế và nối thẳng sang câu hỏi phỏng vấn Java. Ý tưởng lấy cảm hứng từ các site "OS visualized" nhưng **không sao chép nội dung, chữ, giao diện** của site nào.

## Phạm vi task này
1. **Khung view** `js/views/sim.js` (IIFE, `App.registerView('sim', …)`, mục 7 AGENTS.md):
   - `#/sim` = danh sách thẻ mô phỏng; `#/sim/<id>` = một mô phỏng.
   - Registry nội bộ `SIMS = [{id, title, desc, related: ['id câu hỏi có thật'], mount(el) → cleanup}]` để task sau thêm mô phỏng chỉ bằng cách thêm 1 entry.
   - Thanh điều khiển chung: Play/Pause (phím `Space`), Step (`→`), Reset (`R`), thanh tốc độ; gợi ý `<kbd>`. Dọn `setInterval`/`requestAnimationFrame` trong cleanup.
   - Cuối mỗi mô phỏng: ô "Liên hệ phỏng vấn" (2–4 gạch đầu dòng) + chip link tới câu hỏi `related` (`#/bank/<topic>` hoặc id có thật, kiểm bằng `App.questions()`/light index).
2. **Mô phỏng `cpu-sched`**: nhập/sửa bảng process (tên, arrival, burst, priority; có bộ mẫu), chọn FCFS / SJF (non-preemptive) / SRTF / Round Robin (quantum chỉnh được) / Priority. Vẽ **biểu đồ Gantt SVG** chạy theo thời gian, bảng waiting/turnaround/response từng process + trung bình, đếm context switch. Liên hệ: chọn quantum, CFS trên Linux, vì sao `Thread.setPriority` gần như vô tác dụng, sizing thread pool CPU-bound vs IO-bound.
3. **Mô phỏng `race`**: 2 thread cùng tăng `counter++` tách thành 3 bước LOAD / ADD / STORE; người học bấm Step từng thread hoặc Auto (xen kẽ ngẫu nhiên có seed). Chế độ: không khoá (thấy lost update), `synchronized` (thread kia BLOCKED), `AtomicInteger` (CAS thất bại rồi thử lại). Hiện giá trị mong đợi vs thực tế. Liên hệ: `volatile` không đủ cho `++`, CAS/ABA, LongAdder.

## Yêu cầu kỹ thuật
- Logic mô phỏng là **hàm thuần** (input → mảng trạng thái từng tick), tách khỏi phần vẽ; xuất qua `window.SimCore` và `if (typeof module !== 'undefined') module.exports = SimCore`.
- `scripts/test-sim.js`: test node bằng ví dụ sách giáo khoa có đáp án biết trước (FCFS/SJF/SRTF/RR/Priority: avg waiting đúng; race: không khoá với lịch xen kẽ cố định ra 1 thay vì 2, synchronized/atomic luôn đúng). In `OK` hoặc lỗi, exit 1 khi fail.
- Màu chỉ qua biến CSS, selector bắt đầu `.view-sim`, responsive 360px (Gantt cuộn ngang), dark mode.
- Đăng ký view: thêm `'sim'` vào `views` trong `js/core/data-manifest.js`; link nav trong `index.html` (nhóm luyện tập, cạnh `#/labs`) với `data-i18n="nav.sim"` / `navd.sim`; thêm chuỗi vi + en vào `js/core/i18n.js`. **Chỉ thêm, không sửa dòng khác** của 3 file core này.
- Chạy: `node --check js/views/sim.js`, `node scripts/test-sim.js`, `node scripts/check-budget.js`, `node scripts/validate.js`, rồi `node scripts/check-owned.js tasks/T4027-sim-view.md`.

## Notes
- Fixed context switch counting in SimCore (SRTF, RR) to not reset lastPid on process completion
- Updated test expectations to match correct textbook values (RR avg waiting = 12.75, SRTF context switches = 4)
- Fixed race condition test to verify per-thread LOAD-ADD-STORE pattern instead of global sequence
- All tests pass (162/162)
- Budget check OK, validate OK, syntax check OKReviewed-by: verify-only (code/UI task)
