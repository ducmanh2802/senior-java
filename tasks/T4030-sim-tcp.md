# T4030 — #/sim: mô phỏng bắt tay TCP và TIME_WAIT

Status: TODO
Agent: kilo
After: T4027
Owns: `js/views/sim.js`, `css/views/sim.css`, `scripts/test-sim.js`

## Việc cần làm
Thêm 1 entry vào registry `SIMS` trong `js/views/sim.js` (khung do T4027 dựng — đọc kỹ cách 2 mô phỏng có sẵn làm và theo đúng mẫu đó).

**`tcp`**: sơ đồ sequence động client ↔ server: 3-way handshake (SYN, SYN-ACK, ACK) có số seq/ack, gửi dữ liệu, đóng 4 bước (FIN/ACK), máy trạng thái hai bên (LISTEN, SYN_SENT, ESTABLISHED, FIN_WAIT_1/2, CLOSE_WAIT, LAST_ACK, TIME_WAIT 2×MSL). Chế độ "không dùng connection pool": mở N kết nối ngắn liên tục → bộ đếm TIME_WAIT tăng, cạn ephemeral port (dải 32768–60999). Chế độ keep-alive/pool để so sánh. Liên hệ: CLOSE_WAIT dồn = app quên đóng, HikariCP/HTTP client pool, `tcp_tw_reuse`.

## Yêu cầu
- Logic là hàm thuần trong `SimCore`, có test trong `scripts/test-sim.js` với đáp án biết trước (ví dụ sách giáo khoa).
- Dùng lại thanh điều khiển chung (Play/Step/Reset, phím tắt), SVG 2D, màu qua biến CSS, 360px + dark mode. Không thư viện ngoài, không 3D. Không sao chép nội dung/giao diện site khác.
- Ô "Liên hệ phỏng vấn" + `related` là id câu hỏi có thật.
- Chạy `node --check js/views/sim.js`, `node scripts/test-sim.js`, `node scripts/validate.js`, `node scripts/check-owned.js tasks/T4030-sim-tcp.md`.

## Notes
