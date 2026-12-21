# T4201R — Fact-check nội dung mới của T4201

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4201 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed new labs `lab-thread-091` (ThreadLocal rò rỉ bộ nhớ trong pool Tomcat) và `lab-thread-092` (ScheduledExecutorService ném exception thì lần sau không chạy) trong `js/data/labs-thread.js`.

Không có lỗi kỹ thuật:
- lab-thread-091: cơ chế ThreadLocal không remove() trong thread pool tái sử dụng luồng → entry giữ UserContext trong ThreadLocalMap → Old Gen đầy → Full GC → OOM là đúng; sửa bằng try/finally remove() hoặc @RequestScope đúng. Dẫn chứng jstack (200 luồng WAITING, không deadlock/BLOCKED) và heap histogram (nhiều ThreadLocalMap$Entry giữ UserContext) nhất quán.
- lab-thread-092: scheduleAtFixedRate/scheduleWithFixedDelay hủy các lần chạy sau khi task ném exception (trừ CancellationException) là đúng hành vi JDK; luồng worker WAITING trong DelayedWorkQueue.take() đúng; sửa bọc toàn bộ run() trong try/catch đúng.

Markup sạch (không backtick/`${` bên trong template literal, không ký tự Trung/Nhật/Hàn), id tăng dần (091, 092 sau 090), không thêm/xoá mục, không sửa nội dung đã có ở HEAD.

validate.js → OK. check-owned → OK. node --check → OK.
