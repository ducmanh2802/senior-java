# T4649R — Fact-check nội dung mới của T4649

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

## Notes

- security-168: không có lỗi (dữ liệu kỹ thuật đúng, không có chữ nước ngoài, markup đúng).
- security-169: (2 lỗi)
  1. Đã sửa từ "hồ sơ médico" (từ Tây Ban Nha) thành "hồ sơ y tế".
  2. Đã sửa lỗi kỹ thuật: `BeanUtils.copyProperties(Map<String, Object>, user)` không copy field nào từ Map (JavaBean introspection không tìm thấy property trên Map). Thay bằng `BeanWrapper` iteration để bind đúng từ bản đồ vào entity (thuộc lỗi "bản đồ (map)" trong mô tả câu hỏi).
- security-170: (2 lỗi)
  1. Thêm constructor cho `OrderView` và `ItemView` (code gọi `new OrderView(...)`/`new ItemView(...)` sẽ không compile nếu không có constructor).
  2. Thêm getter cho Order entity (`getId`, `getOrderCode`, `getTotal`, `getItems`) vì code gọi `order.getId()`, `order.getOrderCode()`, `order.getTotal()`, `order.getItems()`.

`node scripts/validate.js` → OK. Ghi mới trên index-light.js và related-index/search-index staleness là do các task trước đã thêm câu hỏi không có field `related`.

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4649 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.