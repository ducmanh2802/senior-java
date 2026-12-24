# T4542R — Fact-check nội dung mới của T4542

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4542 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Khong co loi kiem tra: lab-thread-093 va lab-thread-094 du sach.
- lab-thread-093: spring.task.scheduling.pool.size = 1 la mac dung chinh xac cua Spring Boot; scheduling-1 bi block o CompletableFuture.get trong khi sub-task o DelayedWorkQueue => tu that tai nguyen (thread), KHONG phai deadlock (khong co vong khoa monitor). Cach sua (executor rieng + .orTimeout/.join hoac chay tuan tu) chinh xac.
- lab-thread-094: System.out la PrintStream toan cuc JVM, println/print/write synchronized; 197 thread BLOCKED tai PrintStream.println, 1 thread RUNNABLE tai FileOutputStream.writeBytes giu monitor, khong co deadlock. Cach sua (SLF4J + Logback AsyncAppender neverBlock=true) chinh xac.
Khong co loi markup, khong co ky loi backtick/${` trong template literal, khong them/xoa muc. node scripts/validate.js: OK. node scripts/check-owned.js: OK.