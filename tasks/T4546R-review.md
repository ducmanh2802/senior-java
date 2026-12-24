# T4546R — Fact-check nội dung mới của T4546

Status: DONE
Agent: opencode
Owns: `js/data/q-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4546 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- osnet-053: sửa quy tắc Clark receiver (cửa sổ cập nhật đến khi bộ đệm trống đủ min(MSS, một n½ bộ đệm), không phải MSS/2); sửa归属 SWS (kernel, không phải framework/Netty/NIO); sửa tip về tương tác Nagle/TCP_NODELAY.
- osnet-054: sửa tcp_syn_retries từ 75 giây sai thành ~127 giây (man page Linux, tcp_syn_retries=6); sửa mapping lỗi kernel ETIMEDOUT (Java ném SocketException, không phải SocketTimeoutException); sửa code ví dụ thiếu logic kiểm tra idle deadline (thêm vòng catch SocketTimeoutException và so sánh lastActivity với idleDeadlineMs).
- osnet-055: sửa mô tả không công bằng BBR vs CUBIC theo độ sâu bộ đệm (bo ngan: BBR đè CUBIC; bo sâu: CUBIC lấp bo dem, BBR bị hạn chế bằng in-flight cap); sửa ô BBR (latency: hàng đợi gần trong thay vì ~1-2 goi); sửa mô tả pacing của BBR.
- node scripts/build-light-index.js chạy lại; node scripts/check-owned.js tasks/T4546R-review.md → OK. Không có lỗi validate ở js/data/q-osnet.js. (Phần tiếng Việt không dấu của nội dung mới của T4546 được giữ nguyên, ngoài phạm vi sửa lỗi kỹ thuật theo quy tắc task.)