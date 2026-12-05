# T3209R — Fact-check nội dung mới của T3209

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3209 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức, markup, hay ngôn ngữ trong nội dung mới của T3209 (câu hỏi architecture-069/070/071 đã sửa và ~40 câu hỏi mới design-069..design-098, architecture-072..architecture-095). Tất cả kỹ thuật đúng: Kafka exactly-once vs at-least-once, outbox/CDC, Elasticsearch internals, Strangler Fig cutover gates, modular monolith team topology, expand/contract schema migration, DDD aggregate/ACL/context map, Resilience4j patterns, read replica splitting, Dynamo/S3 internals, metrics cardinality, DR RPO/RTO. Validate OK.
