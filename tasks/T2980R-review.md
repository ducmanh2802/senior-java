# T2980R — Fact-check nội dung mới của T2980

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2980 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- **modern-083 (Record vs JPA entity):** Sửa 3 lỗi kỹ thuật:
  1. "Hibernate không thể instantiate record" → sai; Hibernate 6+ instantiate được qua canonical constructor. Vấn đề thực là dirty checking không hoạt động do component final, không setter.
  2. "Thiếu no-arg constructor" → không phải nguyên nhân chính; Hibernate dùng canonical constructor.
  3. "Ứng dụng khởi động bị lỗi instantiate" → sai; khởi động bình thường, lỗi xảy ra lúc flush/merge khi thay đổi bị bỏ qua.
  Cập nhật Pitfall và Trả lời mẫu khi phỏng vấn cho đúng kỹ thuật.

- **modern-084 (Sealed interface cho order state machine):** Không có lỗi kỹ thuật. Nội dung chính xác về sealed interface, pattern matching switch, exhaustiveness, guard when.

- **modern-085 (SequencedCollection cho audit + cache):** Sửa 2 lỗi kỹ thuật về LinkedHashMap:
  1. Comment "`put` di chuyển entry về cuối (latest)" → sai với insertion-order mặc định; chỉ đúng với access-order.
  2. Gọi mô hình FIFO là "LRU đơn giản" → sai; LRU cần access-order=true.
  Cập nhật giải thích, code example, API table, Pitfall, Trả lời mẫu để phân biệt rõ insertion-order (FIFO) vs access-order (LRU).

- Validation `node scripts/validate.js q-java.js` → OK (chỉ lỗi index-light.js cũ, do build-light-index.js fail trên file khác có lỗi pre-existing không thuộc phạm vi task).
