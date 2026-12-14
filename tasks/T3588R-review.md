# T3588R — Fact-check nội dung mới của T3588

Status: DONE
Agent: opencode
Owns: `js/data/lessons-patterns.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3588 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check phần MỚI của T3588 trong `js/data/lessons-patterns.js` (lesson-patterns-011..015). Đã sửa 3 lỗi kỹ thuật (chỉ kiến thức, không đổi văn phong/bố cục):

- **lesson-patterns-011 (Singleton)**: bảng vòng đời Spring viết "hủy khi context đóng" như mặc định mọi bean — sai mặc định. Đã sửa thành: hủy qua callback khi context đóng **nếu bean khai báo destroy method** (@PreDestroy/DisposableBean), @PostConstruct chỉ lo khởi tạo.
- **lesson-patterns-012 (Command/outbox)**: định nghĩa Kafka nói "bên nhận đọc theo thứ tự" không giới hạn — Kafka chỉ bảo đảm thứ tự trong từng partition. Đã sửa thành "đọc theo thứ tự trong từng partition của topic".
- **lesson-patterns-015 (SOLID)**: câu tiêm `Map<String, DiscountPolicy>` và "chọn theo khóa loại khách" thiếu điều kiện: Spring khóa map theo **tên bean**. Đã bổ sung "Spring khóa map theo tên bean nên đặt tên bean theo loại khách".

Đã kiểm và thấy đúng, không sửa: cơ chế holder idiom/double-checked locking/enum singleton, phân biệt Singleton cổ điển vs Spring bean singleton theo ApplicationContext, outbox at-least-once + idempotent phía nhận, LIFO undo của Command, chu trình Composite và lúc chặn ở `add()`, Facade vs Adapter và giới hạn compensation/saga thay rollback xuyên hệ thống, các ví dụ LSP (refund không làm được), Stack extends Vector, OCP bằng DiscountPolicy tiêm qua constructor.

Kiểm chứng đã chạy:
- `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo cũ related-index/search-index chưa sinh lại — file không thuộc task này, integrator xử lý khi tích hợp)
- `node scripts/test-lessons.js` cho từng bài mới: 011 (6/6), 012 (5/5), 013 (6/6), 014 (4/4), 015 (6/6) — tất cả PASS
- `node scripts/check-links.mjs lessons-patterns.js` → 20 link, hỏng 0; tiêu đề 5 video Geekific mới khớp title thật qua oEmbed
- `node scripts/check-owned.js tasks/T3588R-review.md` → `check-owned: OK (js/data/lessons-patterns.js)`
