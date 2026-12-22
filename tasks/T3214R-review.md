# T3214R — Fact-check nội dung mới của T3214

Status: DONE
Agent: opencode
Owns: `js/data/lessons-concurrency.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3214 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa các lỗi trong `lesson-concurrency-035`:
1. **Test compilation error**: `call()` method ném `Exception` (checked), nhưng test code dùng `Runnable` lambda không thể ném checked exception. Đã thêm helper `call()` wrapper ném `RuntimeException` để compile pass.
2. **Test logic error**: Test gốc dùng sequential calls để test rejection, nhưng `call()` synchronous release permit trước khi return → không bao giờ hết permit. Đã rewrite test dùng `CountDownLatch` giữ permit ở trạng thái "đang chạy" để chứng minh trần 20 tất định và rejection khi hết permit.
3. **Test assertion error**: `eq(0, c.available())` sau khi thread join → sai vì permit đã release. Sửa thành `eq(20, c.available())`.
4. **Reference solution**: Đúng kỹ thuật (tryAcquire timeout, rejected counter, release finally, availablePermits monitoring).

Validation pass cho `lessons-concurrency.js`. `node scripts/test-lessons.js` không chạy hết do lỗi syntax có sẵn ở `lessons-microservices.js` (unescaped backtick trong template literal) và `lessons-nextjs.js` (lesson frontend ở file sai) — không phải file của task này.
