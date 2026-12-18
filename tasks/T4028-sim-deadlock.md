# T4028 — #/sim: mô phỏng deadlock

Status: TODO
Agent: kilo
After: T4027
Owns: `js/views/sim.js`, `css/views/sim.css`, `scripts/test-sim.js`

## Việc cần làm
Thêm 1 entry vào registry `SIMS` trong `js/views/sim.js` (khung do T4027 dựng — đọc kỹ cách 2 mô phỏng có sẵn làm và theo đúng mẫu đó).

**`deadlock`**: đồ thị cấp phát tài nguyên (thread = tròn, lock = vuông). Người học thêm cạnh *giữ* / *chờ* hoặc chọn kịch bản mẫu (2 thread chuyển tiền A→B và B→A lấy lock ngược thứ tự; dining philosophers 5 người). Phát hiện vòng chờ và tô đỏ chu trình; hiện đoạn jstack giả lập "Found one Java-level deadlock" khớp tên thread/lock trong đồ thị. Nút áp dụng cách sửa: sắp thứ tự lock (theo id tài khoản), `tryLock(timeout)` — chạy lại để thấy hết deadlock. Liên hệ: 4 điều kiện Coffman, đọc thread dump, lock ordering trong chuyển tiền.

## Yêu cầu
- Logic là hàm thuần trong `SimCore`, có test trong `scripts/test-sim.js` với đáp án biết trước (ví dụ sách giáo khoa).
- Dùng lại thanh điều khiển chung (Play/Step/Reset, phím tắt), SVG 2D, màu qua biến CSS, 360px + dark mode. Không thư viện ngoài, không 3D. Không sao chép nội dung/giao diện site khác.
- Ô "Liên hệ phỏng vấn" + `related` là id câu hỏi có thật.
- Chạy `node --check js/views/sim.js`, `node scripts/test-sim.js`, `node scripts/validate.js`, `node scripts/check-owned.js tasks/T4028-sim-deadlock.md`.

## Notes
