# T3426R — Fact-check nội dung mới của T3426

Status: DONE
Agent: opencode
Owns: `js/data/lessons-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3426 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 7 bài học mới thêm từ T3426:
- lesson-design-001: Rate Limiter (Token Bucket) - đúng kỹ thuật, code compile và pass test
- lesson-design-002: Circuit Breaker - đúng kỹ thuật, state machine đúng, code pass test
- lesson-design-003: Sharding (Range & Hash) - đúng kỹ thuật, consistent hashing, vnode logic đúng
- lesson-design-004: Strategy Pattern - đúng kỹ thuật, Java 21 sealed interface, pattern matching đúng
- lesson-design-005: Payment Strategy - đúng kỹ thuật, Spring bean registration, enum mapping đúng
- lesson-design-006: Outbox Pattern (Relay) - đúng kỹ thuật, send-then-mark order, crash points, retry budget, DLQ đúng
- lesson-design-007: Web Crawler Frontier - đúng kỹ thuật, priority queue, host politeness, dedup đúng

Validation:
- node scripts/validate.js → OK (không có lỗi, chỉ có warning cũ không liên quan)
- node scripts/test-lessons.js → 605/605 exercises pass
- node scripts/build-light-index.js → cập nhật index-light.js thành công

Không phát hiện lỗi kỹ thuật nào cần sửa (API/flag, mặc định, cơ chế, số liệu, markup, ngôn ngữ).
