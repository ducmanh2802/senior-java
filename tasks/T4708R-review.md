# T4708R — Fact-check nội dung mới của T4708

Status: DONE
Agent: opencode
Owns: `js/data/quiz-patterns.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4708 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ 10 câu trắc nghiệm mới của T4708 trong js/data/quiz-patterns.js (qz-patterns-033 → qz-patterns-042, thêm sau qz-patterns-032 ở HEAD):
- 033 (Strategy, trạng thái dùng chung trên singleton bean): đáp án 2 đúng — truyền strategy theo từng lời gọi, không lưu vào trường dùng chung.
- 034 (Observer, memory leak + xóa listener giữa vòng lặp): multi [0,2] đúng; các phương án sai (ưu tiên tự động, async mặc định) được bác đúng.
- 035 (Builder, thiếu validate + lộ tham chiếu list mutable): multi [1,3] đúng.
- 036 (JDK dynamic Proxy chỉ proxy interface; CGLIB cho class): đáp án 1 đúng.
- 037 (Template Method → Strategy tránh bùng nổ tổ hợp lớp con): đáp án 3 đúng.
- 038 (Abstract Factory bảo đảm họ sản phẩm cùng nhà cung cấp): đáp án 0 đúng.
- 039 (Memento đóng gói snapshot, caretaker không xem ruột): đáp án 1 đúng.
- 040 (Mediator giảm mạng lưới phụ thuộc): đáp án 2 đúng.
- 041 (Visitor, double dispatch, trade-off thêm loại node mới): đáp án 3 đúng.
- 042 (Service Locator: phụ thuộc ẩn, lỗi cấu hình lộ muộn, registry toàn cục): multi [3,4] đúng.

Không tìm thấy lỗi kỹ thuật (API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup (backtick, ${, ~~~java đóng đúng), hay chữ nước ngoài lẫn vào → không sửa nội dung, không chỉnh văn phong/độ dài/bố cục theo chỉ thị task.

node scripts/validate.js → OK — không có lỗi.
node scripts/check-owned.js tasks/T4708R-review.md → check-owned: OK (js/data/quiz-patterns.js).