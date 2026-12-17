# T3930R — Fact-check nội dung mới của T3930

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3930 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-thread-073: sửa artifact — `stdout-oom.log` ghi tên thread `[notify-pool-1/2]` nhưng cùng lab (jstack artifact + đáp án, pool từ `Executors.newCachedThreadPool()` dùng default naming) là `pool-1-thread-*`; đổi thành `[pool-1-thread-1/2]` để artifact nhất quán.
lab-thread-073 & lab-thread-074: không còn lỗi kiến thức (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), markup hợp lệ (`~~~` fence đóng, `{{}}` khớp, không backtick, không `${`, không ký tự lạ). Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
