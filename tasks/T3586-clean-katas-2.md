# T3586 — 4 bài refactor clean code tiếp theo (clean-006..009)

Status: DONE
Agent: (free)
After: T3581
Owns: `js/data/clean.js`

## Việc cần làm
Đọc file task T3581 (cùng định dạng, cùng yêu cầu chất lượng và cách kiểm tra) và phần đã thêm ở task đó để **không trùng ý**, id nối tiếp.
Chủ đề: (1) god class 400 dòng trộn validate/DB/HTTP → tách service theo SRP (senior); (2) primitive obsession: tiền là double, số tài khoản là String → value object Money (BigDecimal), AccountNo (mid); (3) field injection + new trực tiếp dependency → constructor injection, interface, dễ test bằng fake (mid); (4) chuỗi if/else theo trạng thái đơn hàng → State pattern hoặc enum có hành vi (senior). Mỗi bài khai báo smells đúng với máy chấm (xem App.clean.RULES trong js/core/cleancode.js).

## Kiểm tra
Như task T3581; cuối cùng `node scripts/build-light-index.js` (nếu đổi dữ liệu câu hỏi/bài học/quiz) và `node scripts/validate.js` → OK.

## Notes
Reviewed-by: verify-only (code/UI task)
