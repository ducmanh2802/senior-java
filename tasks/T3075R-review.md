# T3075R — Fact-check nội dung mới của T3075

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3075 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- **lesson-microservices-039** (Windowing: tumbling window, grace period, suppress): Không có lỗi kiến thức. Nội dung đúng kỹ thuật về Kafka Streams windowing, event-time, watermark, grace period, suppress(). Bài tập `WindowAggregator` và test cases pass (`node scripts/test-lessons.js` OK).
- **lesson-microservices-040** (KStream-KTable join: changelog, upsert, tombstone, co-partitioning): Không có lỗi kiến thức. Nội dung đúng kỹ thuật về KTable semantics, tombstone handling, snapshot join behavior. Bài tập `OrderEnricher` và test cases pass (`node scripts/test-lessons.js` OK).
- **Validation note**: `node scripts/validate.js` báo lỗi `related "microservices-114/144/145/146" không phải id câu hỏi có thật` cho 2 bài học mới. Nguyên nhân: file `js/data/q-microservices.js` có lỗi cú pháp tại dòng 13182 (`${spring.application.name}` chưa escape trong template literal) khiến toàn bộ câu hỏi microservices không nạp được. Các ID này **đúng và tồn tại** trong source của q-microservices.js (xem git diff T3075). Cần owner của q-microservices.js sửa: đổi `${spring.application.name}` → `\${spring.application.name}` tại dòng 13182. Sau khi sửa file đó, validation sẽ pass hoàn toàn.
- `node scripts/test-lessons.js` → `Lesson exercises OK: 549/549` (bao gồm 2 bài mới).
