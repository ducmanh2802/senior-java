# T3098R — Fact-check nội dung mới của T3098

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3098 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- modern-092: Thêm `@Embeddable` annotation cho record `Money` và `Address` trong code minh hoạ (Hibernate 6.2+ yêu cầu annotation này trên record embeddable).
- modern-094: Sửa sai sót về `CopyOnWriteArrayList` — nó CÓ implement `SequencedCollection` (qua `List` interface trong Java 21), không phải loại "không implement". Đã xóa khỏi danh sách "Không implement" và sửa chú thích.
