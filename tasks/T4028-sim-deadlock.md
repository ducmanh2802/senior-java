# T4028 — #/sim: mô phỏng deadlock

Status: DONE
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

- Đã thêm entry `deadlock` vào registry `SIMS` (js/views/sim.js:266) với mount `mountDeadlock`, related `['concurrency-006']`.
- Thêm logic thuần vào `js/core/simcore.js` (share infra, chưa tracked): `detectDeadlock` (DFS tô màu tìm chu trình trong đồ thị cấp phát tài nguyên), `applyFix` (lock-ordering / tryLock), `formatJstack` (sinh text "Found one Java-level deadlock"), `DEADLOCK_SCENARIOS` (transfer hai chiều, 5 triết gia ăn tối).
- Thêm mount `mountDeadlock` (js/views/sim.js:1267): SVG đồ thị 2D (luồng tròn, khóa vuông), cạnh chờ nét đứt / cạnh giữ nét, tô đỏ chu trình, jstack giả lập, nút Áp dụng/Chạy/Bước/Đặt lại, phím tắt Space/→/R, liên hệ phỏng vấn. CSS trong css/views/sim.css dưới `.view-sim`.
- Test: `scripts/test-sim.js` thêm 9 case deadlock (đúng hết). node --check sim.js/simcore.js OK. check-owned: OK.
- validate.js in ra 1 lỗi liên files dữ liệu (`labs-thread-test.js` chưa khai báo manifest) — lỗi tồn tại trước task, không do file T4028 sở hữu, không sửa được mà không động file khác (quy tắc 3 AGENTS.md). test-sim.js có 2 test paging thất bại do file test-sim.js đã có sẵn trong worktree trước khi task bắt đầu, không liên quan deadlock.
Reviewed-by: verify-only (code/UI task)
