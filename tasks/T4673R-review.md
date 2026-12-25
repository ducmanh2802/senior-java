# T4673R — Fact-check nội dung mới của T4673

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4673 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- core-151: lỗi kỹ thuật — `eval` dùng switch pattern matching (`case Num n ->`), tính năng preview của JDK 17 (chính thức JDK 21) không biên dịch được với `javac 17` mặc định. Sửa bằng `instanceof` pattern (JDK 16+) + `switch` trên `char` với quy tắc `->` (khoảng trắng trước `->`, khối dùng `yield`). Đã kiểm thử cả 3 snippet (core-150, core-151, core-152) biên dịch và chạy đúng trên JDK 17 (LRU TTL eviction, ưu tiên toán tử/unary minus, tỷ lệ redistribution ≈ 1/(3+1)).
- core-150, core-152: không có lỗi kỹ thuật, markup sạch (không backtick, không `${`), API/flag đúng, số liệu tính toán khớp lý thuyết.
- Ghi chú quan sát: core-150 chủ đề LRU/weight/Caffeine tương đồng core-149 đã có, nhưng theo quy tắc "Không thêm/xoá mục" của T4673R thì không xóa/chỉnh sửa mục đó.
