# T4029 — #/sim: mô phỏng thay trang (FIFO / LRU / Clock / OPT)

Status: DONE
Agent: kilo
After: T4027
Owns: `js/views/sim.js`, `css/views/sim.css`, `scripts/test-sim.js`

## Việc cần làm
Thêm 1 entry vào registry `SIMS` trong `js/views/sim.js` (khung do T4027 dựng — đọc kỹ cách 2 mô phỏng có sẵn làm và theo đúng mẫu đó).

**`paging`**: nhập chuỗi truy cập trang + số frame (có bộ mẫu). Chạy song song FIFO, LRU, Clock (second chance), OPT: lưới frame theo từng bước, ô hit/miss, đếm page fault; minh hoạ **Belady anomaly** với FIFO (chuỗi 1,2,3,4,1,2,5,1,2,3,4,5: 3 frame = 9 fault, 4 frame = 10 fault). Liên hệ: page cache Linux, cache LRU bằng `LinkedHashMap(accessOrder=true)` + `removeEldestEntry`, Caffeine W-TinyLFU, swap làm GC pause tăng vọt.

## Yêu cầu
- Logic là hàm thuần trong `SimCore`, có test trong `scripts/test-sim.js` với đáp án biết trước (ví dụ sách giáo khoa).
- Dùng lại thanh điều khiển chung (Play/Step/Reset, phím tắt), SVG 2D, màu qua biến CSS, 360px + dark mode. Không thư viện ngoài, không 3D. Không sao chép nội dung/giao diện site khác.
- Ô "Liên hệ phỏng vấn" + `related` là id câu hỏi có thật.
- Chạy `node --check js/views/sim.js`, `node scripts/test-sim.js`, `node scripts/validate.js`, `node scripts/check-owned.js tasks/T4029-sim-paging.md`.

## Notes
Đã thêm mô phỏng paging với 4 thuật toán (FIFO, LRU, Clock/Second Chance, OPT). Logic trong SimCore, UI dùng chung controls, hiển thị lưới frame SVG, có demo Belady anomaly, i18n vi/en, related questions osnet-003..006, core-001. Tất cả test pass (296/296).
Reviewed-by: verify-only (code/UI task)
