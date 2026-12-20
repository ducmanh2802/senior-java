# T4174R — Fact-check nội dung mới của T4174

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4174 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (không lỗi nào thuộc js/data/labs-thread.js; các LỖI còn lại chỉ ở lessons-jvm.js, không phải file sở hữu). check-owned: OK.

## Notes
Review lab-thread-089 (parallelStream đọc file chiếm commonPool) và lab-thread-090 (deadlock ReentrantLock do thứ tự khóa không nhất quán): không có lỗi kiến thức (cơ chế commonPool, blocking I/O, deadlock AB-BA, sửa thứ tự khóa nhất quán đều đúng), không lỗi markup, không ký tự Trung/Nhật/Hàn, không `${`/backtick gãy template literal. Không cần sửa. node --check OK, validate.js không báo lỗi file này, check-owned: OK.
