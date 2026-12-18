# T4031 — #/sim: mô phỏng heap JVM và GC thế hệ

Status: DONE
Agent: kilo
After: T4027
Owns: `js/views/sim.js`, `css/views/sim.css`, `scripts/test-sim.js`

## Việc cần làm
Thêm 1 entry vào registry `SIMS` trong `js/views/sim.js` (khung do T4027 dựng — đọc kỹ cách 2 mô phỏng có sẵn làm và theo đúng mẫu đó).

**`gc`**: heap gồm Eden, S0, S1, Old (kích thước chỉnh được). Người học cấp phát object (ngắn hạn / dài hạn / object lớn); Eden đầy → minor GC: object sống chép sang Survivor, tăng tuổi, vượt ngưỡng tenuring (mặc định 15, chỉnh được) → promote sang Old; Old đầy → full GC (hiện pause lớn). Đồ thị heap theo thời gian, đếm số lần GC và tổng pause giả lập. Kịch bản mẫu: memory leak (cache static không giới hạn) → Old tăng dần tới OutOfMemoryError. Ghi rõ đây là **mô hình đơn giản hoá** (G1 thật chia region). Liên hệ: chọn G1 vs ZGC, đọc GC log, `-Xmx` trong container, tìm leak bằng heap dump.

## Yêu cầu
- Logic là hàm thuần trong `SimCore`, có test trong `scripts/test-sim.js` với đáp án biết trước (ví dụ sách giáo khoa).
- Dùng lại thanh điều khiển chung (Play/Step/Reset, phím tắt), SVG 2D, màu qua biến CSS, 360px + dark mode. Không thư viện ngoài, không 3D. Không sao chép nội dung/giao diện site khác.
- Ô "Liên hệ phỏng vấn" + `related` là id câu hỏi có thật.
- Chạy `node --check js/views/sim.js`, `node scripts/test-sim.js`, `node scripts/validate.js`, `node scripts/check-owned.js tasks/T4031-sim-gc.md`.

## Notes
GC simulation already implemented in T4027. SIMS registry entry exists (id: 'gc'), mountGc function fully implemented with: configurable Eden/Survivor/Old sizes, object allocation (short/long/large kinds), minor GC with copying and tenuring promotion, full GC with mark-compact, heap-over-time chart, GC metrics (counts, pause), memory leak scenario leading to OOM, interview relevance section. All 446 tests pass, validation OK.Reviewed-by: verify-only (code/UI task)
