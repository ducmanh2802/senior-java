# T3754R — Fact-check nội dung mới của T3754

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3754 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- **design-032 (sửa 1 lỗi kiến thức trong nội dung mới):** câu "Load balancer cũng cần sticky session cho WebSocket, nếu không kết nối sẽ rơi sang gateway khác giữa chừng" sai cơ chế — kết nối WebSocket đã thiết lập luôn nằm ở gateway đã nhận handshake, LB không chuyển nó giữa chừng. Đã sửa thành: sticky chỉ cần khi gateway giữ state cục bộ mà không dùng registry dùng chung; thiết kế trong bài dùng Redis + pub/sub nên reconnect vào bất kỳ gateway nào cũng được.
- **design-031:** không có lỗi. Đã kiểm chứng: composite dùng giây + MAX_TS là mốc cuối cửa sổ (đúng, tránh tràn 1e9 của ms), merge top-K bằng max-heap cho danh sách giảm dần, ZREVRANGE O(log N + K), ZADD GT chỉ cập nhật khi điểm mới cao hơn (đúng ngữ cảnh gửi tổng điểm), caveat độ chính xác double của Redis đúng.
- **design-033:** không có lỗi. Min-heap → max-heap khi merge danh sách giảm dần là đúng.
- **design-034:** không có lỗi. Manifest size 8388608 = 2 chunk × 4MiB khớp offsets; giữ nguyên salt sau khi đã có chunk là đúng (đổi salt lệch mọi hash cũ); convergent encryption = khóa suy ra từ hash(chunk) đúng.
- **design-035:** không có lỗi trong nội dung mới. `hold_expires_at` khớp schema `seat` ở HEAD; ORDER BY id trước FOR UPDATE, SKIP LOCKED cho expiry worker, cột created_at cho FIFO waitlist đều đúng.
- **design-036:** không có lỗi. DispatcherServlet lấy HandlerExecutionChain từ HandlerMapping rồi HandlerAdapter gọi handler thống nhất — đúng luồng Spring MVC (Framework 6).
- **design-037:** không có lỗi. Characterization test và tách interface Refundable thay vì ném UnsupportedOperationException là đúng điểm LSP/ISP.
- **design-038:** không có lỗi. Đã kiểm chứng bằng JDK 17 thật: `Collectors.toUnmodifiableMap` trùng key ném IllegalStateException và có overload 3 tham số nhận merge function; inject Map<String,T> trong Spring cho key = tên bean là đúng.
- **design-039:** không có lỗi. `Objects.requireNonNull` trong constructor Money và validate ràng buộc liên-field trong build() đúng.
- **design-040:** không có lỗi. @TransactionalEventListener mặc định fallbackExecution=false nên publish ngoài transaction bị bỏ qua im lặng; @EventListener đồng bộ chạy ngay trong transaction — đều đúng với Spring Framework 6.

`node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3754R-review.md` → `check-owned: OK`. Không sửa nội dung có ở HEAD, không thêm/xoá mục, không chỉnh văn phong.
