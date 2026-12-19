# T4102R — Fact-check nội dung mới của T4102

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4102 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lab-thread-084: Sửa lỗi biên dịch — `private final ProductRepository repository;` (biến thành viên) bị truy cập từ `public static synchronized Product load(String id)` (phương thức tĩnh) gây lỗi compile. Đổi thành `private static final ProductRepository repository;` tại `js/data/labs-thread.js:15533`.
- lab-thread-083: không có lỗi kỹ thuật (cơ chế commonPool starvation, .join() chặn Tomcat, hoặc executor riêng + orTimeout đều chính xác).
- Không chạm nội dung đã có ở HEAD (labs 001–082).
