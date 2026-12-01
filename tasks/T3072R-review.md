# T3072R — Fact-check nội dung mới của T3072

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3072 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức. Đã fact-check 3 câu mới (architecture-090, 091, 092):
- architecture-090: context map, customer/supplier, conformist, ACL, shared kernel, OHS/published language, Event Storming — định nghĩa và quan hệ đúng.
- architecture-091: one-transaction-one-aggregate, tham chiếu bằng id, @Version optimistic locking (OptimisticLockException, lost update), kích thước aggregate, code JPA — đúng.
- architecture-092: domain vs integration event, @DomainEvents, outbox (atomic với aggregate change, publish sau commit), schema versioning, khi nào DDD over-engineering — đúng.
Không sửa nội dung (không có lỗi). File `node --check` OK; `node scripts/validate.js` không báo lỗi nào thuộc `q-system-design.js` (các lỗi còn lại nằm ở file của agent khác: q-concurrency-jvm.js, q-spring-data.js — không thuộc quyền sở hữu của task này).
