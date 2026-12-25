# T4615R — Fact-check nội dung mới của T4615

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4615 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lab-thread-095: Sửa `catch (IllegalStateException e)` ở `awaitAdvance(timeout)` — `Phaser.awaitAdvance()` không ném `IllegalStateException` (chỉ ném `InterruptedException`; timed version trả `boolean` khi timeout). Thay bằng kiểm tra giá trị trả về `boolean` + bắt `InterruptedException`. Cùng sửa `awaitAdvance()` ở cách 2 (line sau `if (completed)`) thiếu try/catch `InterruptedException`.
- lab-thread-096: không có lỗi kỹ thuật/markup/foreign-word.
