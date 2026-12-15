# T3756R — Fact-check nội dung mới của T3756

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3756 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới của T3756 (`lesson-microservices-047`, `048`). Đã sửa các lỗi sau (chỉ trong `js/data/lessons-microservices.js`):

- `lesson-microservices-047` (body): sửa cụm chữ vô nghĩa lẫn tiếng Anh "Ngưỡng quá nh sensitively" → "Ngưỡng quá nhạy (failure-rate threshold quá thấp)".
- `lesson-microservices-047` (body): bỏ chỉ dẫn mơ hồ/sai thứ tự "Retry với backoff trước circuit breaker" → retry có giới hạn cho lỗi tạm thời và tránh retry khi mạch đang Open (chỉ làm chậm fail-fast).
- `lesson-microservices-047` (bài tập): reference/starter cũ đếm lỗi tích lũy từ khi reset, `Deque<Long> window` chỉ ghi timestamp mà không bao giờ loại phần tử cũ — mâu thuẫn với "sliding window" được dạy trong body. Đã sửa thành sliding window theo thời gian 10 giây thật (lưu `{at, ok}`, loại phần tử cũ hơn `WINDOW_MS` trước khi tính tỉ lệ, dùng Clock), bổ sung mô tả này vào prompt/hints/explain.
- `lesson-microservices-047` (bài tập): reference cũ khai `call()` là `synchronized` nên giữ lock trong lúc gọi supplier xuống dòng (tuần tự hoá mọi lời gọi, trái với khuyến nghị bulkhead trong body). Đã sửa: chỉ đồng bộ hoá đoạn cập nhật state/window, gọi supplier ngoài lock; `state()` cũng đồng bộ hoá.
- `lesson-microservices-047` (test): test "fail fast" cũ chỉ kiểm tra có ném RuntimeException, không kiểm chứng supplier không bị gọi. Đã sửa để đếm số lần supplier được gọi (phải bằng 0 khi Open) và thêm case probe thất bại → quay lại Open + chưa hết thời gian chờ thứ hai thì vẫn Open.
- `lesson-microservices-048` (body): sửa câu sai "Transaction phân tán không có 2PC" → "thường không dùng 2PC (two-phase commit) vì blocking và gắn chặt các service" (2PC tồn tại nhưng không phù hợp với microservices).
- `lesson-microservices-048` (bài tập): reference cũ compensate vô điều kiện (refund/release) trong catch kể cả khi bước đó chưa thành công — trái với nguyên tắc body dạy. Đã sửa: chỉ refund khi `o.charged`, chỉ release khi `o.stockReserved`, vẫn giữ thứ tự ngược.
- `lesson-microservices-048` (test): test "idempotent compensate" cũ chỉ kiểm tra lại 2 cờ boolean (luôn đúng kể cả khi refund/release chạy trùng). Đã sửa để đếm số lần xuất hiện "refund"/"release" trong log, phải đúng 1 mỗi loại sau khi gọi compensate lần hai.

Kiểm thử: `node scripts/test-lessons.js lesson-microservices-047` PASS 6/6; `lesson-microservices-048` PASS 4/4 (starter biên dịch được và không pass hết như yêu cầu); `node scripts/validate.js` → "OK — không có lỗi." (các cảnh báo còn lại là có sẵn từ trước, ngoài file sở hữu); `node scripts/check-owned.js tasks/T3756R-review.md` → "check-owned: OK".
