# T4099R — Fact-check nội dung mới của T4099

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4099 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- concurrency-124 (SingleFlight): lỗi cơ chế — khi `fn.get()` ném lỗi, `done` không được đặt thành true (bị bỏ qua trong nhánh catch), các thread gọi `get()` thức dậy bằng `notifyAll()` nhưng lại kiểm tra `while (!done)` vẫn true => chờ mãi vì không còn `notifyAll()` nào nữa. Sửa: đặt `newCall.done = true;` trong khối `finally` (thực thi cả hai nhánh thành công và lỗi), chờ `get()` thoát đúng và ném exception ra caller.
- concurrency-122 (SimpleLatch), concurrency-123 (SlidingWindowLimiter): không có lỗi kiến thức/markup.
- Không chỉnh văn phong, độ dài, bố cục; chỉ sửa lỗi kỹ thuật.
